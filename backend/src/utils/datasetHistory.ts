import { sql } from "../config/db.js";

const TRACKED = [
  "language_code",
  "text",
  "standard_form",
  "meaning_en",
  "register",
  "spelling_style",
  "category",
  "context",
  "tags",
  "slang_status",
  "status",
  "review_note",
  "source",
  "naturalness_score",
] as const;

const pick = (row: Record<string, unknown> | null) =>
  row
    ? Object.fromEntries(
        TRACKED.filter((k) => k in row).map((k) => [k, row[k]]),
      )
    : null;

/** Audit trail: one history row per change, storing only tracked fields. */
export async function recordHistory(
  entry_id: string,
  changed_by: string | null,
  action: string,
  before: Record<string, unknown> | null,
  after: Record<string, unknown> | null,
) {
  await sql`INSERT INTO dataset_entry_history (entry_id, changed_by, action, before, after)
            VALUES (${entry_id}, ${changed_by}, ${action}, ${JSON.stringify(pick(before))}::jsonb, ${JSON.stringify(pick(after))}::jsonb)`;
}
