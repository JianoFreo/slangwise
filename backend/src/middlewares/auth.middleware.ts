import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { sql } from "../config/db.js";
import { ENV } from "../config/env.js";

export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const h = req.headers.authorization;
  const token = h?.startsWith("Bearer ") ? h.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Missing token" });
  let payload: { user_id: string };
  try {
    payload = jwt.verify(token, ENV.JWT_SECRET) as { user_id: string };
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
  const [user] =
    await sql`SELECT user_id, username, role, display_name, contributor_languages, account_status
                           FROM users WHERE user_id = ${payload.user_id}`;
  if (!user || user.account_status !== "active")
    return res.status(401).json({ message: "Account unavailable" });
  req.user = {
    user_id: user.user_id,
    username: user.username,
    role: user.role,
    display_name: user.display_name,
    contributor_languages: user.contributor_languages ?? [],
  };
  next();
}
