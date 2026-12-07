import type { Request, Response } from "express";
import { sql } from "../../config/db.js";
import { parseOr400 } from "../../utils/validate.js";
import { updateRow } from "../../utils/patch.js";
import { logActivity } from "../../utils/activityLogger.js";
import { EFFECTIVE_STREAK_SQL } from "../../utils/progress.js";
import { UserListQuery, UserUpdateSchema, ActivityQuery } from "./dto/dataset.dto.js";

const SAFE = `user_id, username, email, display_name, role, account_status, contributor_languages, xp, ${EFFECTIVE_STREAK_SQL} AS streak_days, last_active_date, created_at`;

export async function listUsers(req: Request, res: Response) {
  const q = parseOr400(UserListQuery, req.query, res);
  if (!q) return;
  const like = q.search ? `%${q.search}%` : null;
  const where = `($1::text IS NULL OR role = $1) AND ($2::text IS NULL OR username ILIKE $2 OR display_name ILIKE $2 OR email ILIKE $2)`;
  const users = await sql.query(`SELECT ${SAFE} FROM users WHERE ${where} ORDER BY id DESC LIMIT $3 OFFSET $4`, [q.role ?? null, like, q.limit, q.offset]);
  const [{ total }] = await sql.query(`SELECT count(*)::int AS total FROM users WHERE ${where}`, [q.role ?? null, like]);
  res.json({ users, total });
}

export async function updateUser(req: Request<{ userId: string }>, res: Response) {
  const b = parseOr400(UserUpdateSchema, req.body, res);
  if (!b) return;
  const me = req.user!.user_id;
  if (req.params.userId === me && (b.role && b.role !== "admin" || b.account_status === "deactivated")) {
    return res.status(400).json({ message: "You can't demote or deactivate yourself" });
  }
  if (b.contributor_languages?.length) {
    const known = await sql`SELECT language_code FROM languages WHERE language_code = ANY(${b.contributor_languages}::text[])`;
    if (known.length !== new Set(b.contributor_languages).size) return res.status(400).json({ message: "Unknown language in contributor_languages" });
  }
  const user = await updateRow("users", "user_id", req.params.userId, b, SAFE);
  if (!user) return res.status(404).json({ message: "User not found" });
  await logActivity(me, "user.update", { target_type: "user", target_id: req.params.userId, metadata: b });
  res.json({ user });
}

export async function listActivity(req: Request, res: Response) {
  const q = parseOr400(ActivityQuery, req.query, res);
  if (!q) return;
  const where = `($1::text IS NULL OR a.action LIKE $1 || '%') AND ($2::text IS NULL OR a.user_id = $2)`;
  const logs = await sql.query(
    `SELECT a.id, a.user_id, u.username, u.display_name, a.action, a.status, a.target_type, a.target_id, a.metadata, a.created_at
     FROM activity_logs a LEFT JOIN users u ON u.user_id = a.user_id WHERE ${where} ORDER BY a.id DESC LIMIT $3 OFFSET $4`,
    [q.action ?? null, q.user_id ?? null, q.limit, q.offset],
  );
  const [{ total }] = await sql.query(`SELECT count(*)::int AS total FROM activity_logs a WHERE ${where}`, [q.action ?? null, q.user_id ?? null]);
  res.json({ logs, total });
}
