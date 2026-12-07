import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { sql } from "../../config/db.js";
import { ENV } from "../../config/env.js";
import { parseOr400 } from "../../utils/validate.js";
import { logActivity } from "../../utils/activityLogger.js";
import { EFFECTIVE_STREAK_SQL } from "../../utils/progress.js";
import { OAuth2Client } from "google-auth-library";
import {
  SignupSchema,
  LoginSchema,
  GoogleAuthSchema,
  type Signup,
  type Login,
  type GoogleAuth,
  type SafeUser,
} from "./dto/auth.dto.js";

export const SAFE_USER_COLUMNS = `user_id, username, email, display_name, role, account_status, home_language,
  learning_language, learning_goal, xp, ${EFFECTIVE_STREAK_SQL} AS streak_days, last_active_date::text, contributor_languages, onboarded`;

const sign = (user_id: string) =>
  jwt.sign({ user_id }, ENV.JWT_SECRET, {
    expiresIn: ENV.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"],
  });

export async function signup(
  req: Request<{}, Signup.response | Signup.error, Signup.body>,
  res: Response<Signup.response | Signup.error>,
) {
  const body = parseOr400(SignupSchema, req.body, res);
  if (!body) return;
  const [dup] =
    await sql`SELECT 1 FROM users WHERE LOWER(username) = LOWER(${body.username}) OR LOWER(email) = LOWER(${body.email})`;
  if (dup)
    return res.status(409).json({ message: "Username or email already taken" });
  const [lang] =
    await sql`SELECT 1 FROM languages WHERE language_code = ${body.learning_language} AND status <> 'coming_soon'`;
  if (!lang)
    return res.status(400).json({ message: "That language isn't available yet" });

  const hash = await bcrypt.hash(body.password, 10);
  // role is always learner here; contributors/admins are promoted by an admin
  const [user] = (await sql.query(
    `INSERT INTO users (username, email, password_hash, display_name, role, learning_language)
     VALUES ($1, $2, $3, $4, 'learner', $5) RETURNING ${SAFE_USER_COLUMNS}`,
    [
      body.username,
      body.email.toLowerCase(),
      hash,
      body.display_name ?? body.username,
      body.learning_language,
    ],
  )) as SafeUser[];
  await logActivity(user.user_id, "auth.signup", {
    target_type: "user",
    target_id: user.user_id,
  });
  res.status(201).json({ token: sign(user.user_id), user, role: user.role });
}

export async function login(
  req: Request<{}, Login.response | Login.error, Login.body>,
  res: Response<Login.response | Login.error>,
) {
  const body = parseOr400(LoginSchema, req.body, res);
  if (!body) return;
  const [row] =
    await sql`SELECT user_id, password_hash, account_status FROM users
                          WHERE LOWER(username) = LOWER(${body.username}) OR LOWER(email) = LOWER(${body.username})`;
  // Google-only accounts have no password_hash: they fail here like a wrong password
  if (!row || !row.password_hash || !(await bcrypt.compare(body.password, row.password_hash))) {
    return res.status(401).json({ message: "Mali ang username o password" });
  }
  if (row.account_status !== "active")
    return res.status(403).json({ message: "Account is deactivated" });

  const [user] = (await sql.query(
    `SELECT ${SAFE_USER_COLUMNS} FROM users WHERE user_id = $1`,
    [row.user_id],
  )) as SafeUser[];
  await logActivity(user.user_id, "auth.login", {
    target_type: "user",
    target_id: user.user_id,
  });
  res.json({ token: sign(user.user_id), user, role: user.role });
}

const google = new OAuth2Client();

/** Turns an email's local part into a free username (3-32 chars of letters, numbers, _ and .). */
async function freeUsername(email: string) {
  const base = (email.split("@")[0].replace(/[^a-zA-Z0-9_.]/g, "").slice(0, 24) || "user").padEnd(3, "0");
  for (let i = 0; i < 8; i++) {
    const candidate = i === 0 ? base : `${base}${Math.floor(1000 + Math.random() * 9000)}`;
    const [taken] = await sql`SELECT 1 FROM users WHERE LOWER(username) = LOWER(${candidate})`;
    if (!taken) return candidate;
  }
  return `${base}${Date.now().toString(36)}`;
}

/**
 * Sign up or log in with Google. The frontend gets an ID token from Google Identity Services and sends it here;
 * we verify its signature and audience, then log in the account with that Google id, link it to an existing
 * account with the same (Google-verified) email, or create a new learner account.
 */
export async function googleAuth(
  req: Request<{}, GoogleAuth.response | GoogleAuth.error, GoogleAuth.body>,
  res: Response<GoogleAuth.response | GoogleAuth.error>,
) {
  if (!ENV.GOOGLE_CLIENT_ID) return res.status(503).json({ message: "Google sign-in isn't set up on this server" });
  const body = parseOr400(GoogleAuthSchema, req.body, res);
  if (!body) return;

  let payload;
  try {
    const ticket = await google.verifyIdToken({ idToken: body.credential, audience: ENV.GOOGLE_CLIENT_ID });
    payload = ticket.getPayload();
  } catch {
    return res.status(401).json({ message: "Google sign-in failed. Please try again." });
  }
  if (!payload?.sub || !payload.email || !payload.email_verified) {
    return res.status(401).json({ message: "Your Google account has no verified email" });
  }
  const email = payload.email.toLowerCase();

  let [row] = await sql`SELECT user_id, account_status, google_sub FROM users WHERE google_sub = ${payload.sub}`;
  let created = false;
  if (!row) {
    [row] = await sql`SELECT user_id, account_status, google_sub FROM users WHERE LOWER(email) = ${email}`;
    if (row?.google_sub && row.google_sub !== payload.sub) {
      return res.status(409).json({ message: "This email is linked to a different Google account" });
    }
    if (row) {
      await sql`UPDATE users SET google_sub = ${payload.sub} WHERE user_id = ${row.user_id}`;
      await logActivity(row.user_id, "auth.google_link", { target_type: "user", target_id: row.user_id });
    }
  }
  if (!row) {
    let learning_language: string | null = null;
    if (body.learning_language) {
      const [lang] = await sql`SELECT 1 FROM languages WHERE language_code = ${body.learning_language} AND status <> 'coming_soon'`;
      if (!lang) return res.status(400).json({ message: "That language isn't available yet" });
      learning_language = body.learning_language;
    }
    [row] = await sql`
      INSERT INTO users (username, email, password_hash, google_sub, display_name, role, learning_language)
      VALUES (${await freeUsername(email)}, ${email}, NULL, ${payload.sub}, ${payload.name?.slice(0, 60) || null}, 'learner', ${learning_language})
      RETURNING user_id, account_status`;
    created = true;
    await logActivity(row.user_id, "auth.signup", { target_type: "user", target_id: row.user_id, metadata: { via: "google" } });
  }
  if (row.account_status !== "active") return res.status(403).json({ message: "Account is deactivated" });

  const [user] = (await sql.query(`SELECT ${SAFE_USER_COLUMNS} FROM users WHERE user_id = $1`, [row.user_id])) as SafeUser[];
  if (!created) await logActivity(user.user_id, "auth.login", { target_type: "user", target_id: user.user_id, metadata: { via: "google" } });
  res.status(created ? 201 : 200).json({ token: sign(user.user_id), user, role: user.role, created });
}
