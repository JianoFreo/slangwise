import type { Request, Response, NextFunction } from "express";
import { sql } from "../config/db.js";
import { ENV } from "../config/env.js";

/** Per-learner daily AI budget (Asia/Manila day), counted from ai_requests. Staff are not limited. */
export async function aiRateLimit(req: Request, res: Response, next: NextFunction) {
  if (req.user!.role !== "learner") return next();
  const [r] = await sql`SELECT count(*)::int AS n FROM ai_requests
                        WHERE user_id = ${req.user!.user_id} AND status <> 'invalid_output'
                          AND created_at >= ((now() AT TIME ZONE 'Asia/Manila')::date::timestamp AT TIME ZONE 'Asia/Manila')`;
  if (r.n >= ENV.AI_DAILY_LIMIT) {
    return res.status(429).json({ message: "Pahinga muna tayo, bukas ulit! 😅", limit: ENV.AI_DAILY_LIMIT });
  }
  next();
}
