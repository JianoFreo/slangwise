import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { sql } from "../../config/db.js";
import { ENV } from "../../config/env.js";
import { parseOr400 } from "../../utils/validate.js";
import { logActivity } from "../../utils/activityLogger.js";
import { EFFECTIVE_STREAK_SQL } from "../../utils/progress.js";
import {
  SignupSchema,
  LoginSchema,
  type Signup,
  type Login,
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
  if (!row || !(await bcrypt.compare(body.password, row.password_hash))) {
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
