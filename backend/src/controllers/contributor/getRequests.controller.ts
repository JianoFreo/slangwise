import type { Request, Response } from "express";
import { sql } from "../../config/db.js";
import { parseOr400 } from "../../utils/validate.js";
import { listEntries } from "../../utils/entryQuery.js";
import { EntryListQuery, type ListEntries } from "./dto/dataset.dto.js";

/** Contributors only see their assigned languages; admins see everything. */
export const allowedLanguages = (req: Request) => (req.user!.role === "admin" ? null : req.user!.contributor_languages);

export async function getEntries(req: Request, res: Response<ListEntries.response | ListEntries.error>) {
  const q = parseOr400(EntryListQuery, req.query, res);
  if (!q) return;
  res.json(await listEntries(q, allowedLanguages(req), req.user!.user_id));
}

export async function getEntryHistory(req: Request<{ entryId: string }>, res: Response) {
  const [e] = await sql`SELECT language_code FROM dataset_entries WHERE entry_id = ${req.params.entryId}`;
  if (!e) return res.status(404).json({ message: "Entry not found" });
  const allowed = allowedLanguages(req);
  if (allowed && !allowed.includes(e.language_code)) return res.status(403).json({ message: "Not one of your languages" });
  const history = await sql`SELECT h.id, h.entry_id, h.changed_by, u.display_name AS changed_by_name, h.action, h.before, h.after, h.created_at
                            FROM dataset_entry_history h LEFT JOIN users u ON u.user_id = h.changed_by
                            WHERE h.entry_id = ${req.params.entryId} ORDER BY h.id DESC`;
  res.json({ history });
}

/** Everything pending human review in the caller's languages: submissions, AI drafts, learner suggestions, stale flags. */
export async function getReviewQueue(req: Request, res: Response) {
  const allowed = allowedLanguages(req);
  const entries = await sql`
    SELECT d.*, u.display_name AS created_by_name FROM dataset_entries d LEFT JOIN users u ON u.user_id = d.created_by
    WHERE d.status = 'pending_review' AND (${allowed}::text[] IS NULL OR d.language_code = ANY(${allowed}::text[]))
    ORDER BY CASE d.source WHEN 'learner_suggestion' THEN 0 WHEN 'ai_draft' THEN 1 ELSE 2 END, d.created_at
    LIMIT 200`;
  const counts = await sql`
    SELECT source, count(*)::int AS n FROM dataset_entries
    WHERE status = 'pending_review' AND (${allowed}::text[] IS NULL OR language_code = ANY(${allowed}::text[])) GROUP BY source`;
  res.json({ entries, counts });
}

export async function getMyStats(req: Request, res: Response) {
  const uid = req.user!.user_id;
  const [stats] = await sql`
    SELECT count(*)::int AS submitted,
      count(*) FILTER (WHERE status = 'approved')::int AS approved,
      count(*) FILTER (WHERE status = 'rejected')::int AS rejected,
      count(*) FILTER (WHERE status = 'pending_review')::int AS pending,
      (SELECT count(*)::int FROM dataset_entry_history h WHERE h.changed_by = ${uid} AND h.action LIKE 'review:%') AS reviews_done,
      (SELECT count(*)::int FROM votes v WHERE v.user_id = ${uid}) AS votes
    FROM dataset_entries WHERE created_by = ${uid} AND source IN ('contributor', 'admin')`;
  const decided = stats.approved + stats.rejected;
  res.json({ stats: { ...stats, approval_rate: decided ? Math.round((stats.approved / decided) * 100) : null }, languages: allowedLanguages(req) });
}
