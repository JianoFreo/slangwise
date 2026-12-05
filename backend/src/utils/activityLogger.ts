import { sql } from "../config/db.js";

export async function logActivity(
  user_id: string | null,
  action: string,
  opts: {
    status?: "success" | "failure" | "blocked";
    target_type?: string;
    target_id?: string;
    metadata?: Record<string, unknown>;
  } = {},
) {
  try {
    await sql`INSERT INTO activity_logs (user_id, action, status, target_type, target_id, metadata)
              VALUES (${user_id}, ${action}, ${opts.status ?? "success"}, ${opts.target_type ?? null},
                      ${opts.target_id ?? null}, ${JSON.stringify(opts.metadata ?? {})})`;
  } catch (e) {
    console.error("activity log failed", e);
  }
}
