import type { Request, Response } from "express";
import { sql } from "../../config/db.js";
import { SAFE_USER_COLUMNS } from "./postRequests.controller.js";
import type { Me, SafeUser } from "./dto/auth.dto.js";

export async function me(req: Request, res: Response<Me.response | Me.error>) {
  const [user] = (await sql.query(
    `SELECT ${SAFE_USER_COLUMNS} FROM users WHERE user_id = $1`,
    [req.user!.user_id],
  )) as SafeUser[];
  if (!user) return res.status(404).json({ message: "User not found" });
  res.json({ user });
}
