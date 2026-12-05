import type { Request, Response } from "express";
import { sql } from "../../config/db.js";
import { parseOr400 } from "../../utils/validate.js";
import { updateRow } from "../../utils/patch.js";
import { SAFE_USER_COLUMNS } from "../auth/postRequests.controller.js";
import { ProfileUpdateSchema } from "./dto/learner.dto.js";

export async function updateProfile(req: Request, res: Response) {
  const b = parseOr400(ProfileUpdateSchema, req.body, res);
  if (!b) return;
  if (b.learning_language) {
    const [l] = await sql`SELECT 1 FROM languages WHERE language_code = ${b.learning_language} AND status <> 'coming_soon'`;
    if (!l) return res.status(400).json({ message: "That language isn't available yet" });
  }
  const user = await updateRow("users", "user_id", req.user!.user_id, b, SAFE_USER_COLUMNS);
  res.json({ user });
}
