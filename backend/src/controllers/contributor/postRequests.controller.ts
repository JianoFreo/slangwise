import type { Request, Response } from "express";
import { scheduleEmbedding } from "../../services/ai/embeddings.js";
import { sql } from "../../config/db.js";
import { parseOr400, sentKeysOnly } from "../../utils/validate.js";
import { recordHistory } from "../../utils/datasetHistory.js";
import { updateRow } from "../../utils/patch.js";
import { logActivity } from "../../utils/activityLogger.js";
import { allowedLanguages } from "./getRequests.controller.js";
import {
  CreateEntrySchema,
  ReviewSchema,
  type ReviewEntry,
} from "./dto/dataset.dto.js";

export const canUseLanguage = (req: Request, code: string) => {
  const allowed = allowedLanguages(req);
  return allowed === null || allowed.includes(code);
};

/** Contributors submit to review; admins may add straight to approved (they are the human reviewer). */
export async function createEntry(req: Request, res: Response) {
  const b = parseOr400(CreateEntrySchema, req.body, res);
  if (!b) return;
  if (!canUseLanguage(req, b.language_code))
    return res
      .status(403)
      .json({
        message: "You can only add entries for your assigned languages",
      });
  const [lang] =
    await sql`SELECT 1 FROM languages WHERE language_code = ${b.language_code}`;
  if (!lang) return res.status(400).json({ message: "Unknown language" });
  const isAdmin = req.user!.role === "admin";
  const status = isAdmin
    ? (b.status ?? "approved")
    : b.status === "draft"
      ? "draft"
      : "pending_review";
  const approvedNow = status === "approved";
  const [entry] = await sql`
    INSERT INTO dataset_entries (language_code, text, standard_form, meaning_en, register, spelling_style, category, context, tags, slang_status,
                                 source, status, created_by, reviewed_by, reviewed_at)
    VALUES (${b.language_code}, ${b.text}, ${b.standard_form ?? null}, ${b.meaning_en ?? null}, ${b.register}, ${b.spelling_style},
            ${b.category}, ${b.context ?? null}, ${b.tags}::text[], ${b.slang_status}, ${isAdmin ? "admin" : "contributor"}, ${status},
            ${req.user!.user_id}, ${approvedNow ? req.user!.user_id : null}, ${approvedNow ? new Date().toISOString() : null})
    RETURNING *`;
  await recordHistory(entry.entry_id, req.user!.user_id, "create", null, entry);
  if (entry.status === "approved") scheduleEmbedding();
  res.status(201).json({ entry });
}

const DECISION_STATUS = {
  approve: "approved",
  reject: "rejected",
  stale: "stale",
  pending_review: "pending_review",
} as const;

/** Human review: approve / reject / mark stale (optionally with edits). The only path to "approved" for submissions and AI drafts. */
export async function reviewEntry(
  req: Request<
    ReviewEntry.params,
    ReviewEntry.response | ReviewEntry.error,
    ReviewEntry.body
  >,
  res: Response<ReviewEntry.response | ReviewEntry.error>,
) {
  const b = parseOr400(ReviewSchema, req.body, res);
  if (!b) return;
  const [before] =
    await sql`SELECT * FROM dataset_entries WHERE entry_id = ${req.params.entryId}`;
  if (!before) return res.status(404).json({ message: "Entry not found" });
  if (!canUseLanguage(req, before.language_code))
    return res.status(403).json({ message: "Not one of your languages" });
  if (
    req.user!.role !== "admin" &&
    before.created_by === req.user!.user_id &&
    b.decision === "approve"
  ) {
    return res
      .status(403)
      .json({ message: "Someone else has to approve your own submission" });
  }
  if (b.patch?.language_code && !canUseLanguage(req, b.patch.language_code))
    return res.status(403).json({ message: "Not one of your languages" });
  const after = await updateRow<Record<string, unknown>>(
    "dataset_entries",
    "entry_id",
    req.params.entryId,
    {
      ...(b.patch
        ? sentKeysOnly(b.patch, (req.body as { patch?: unknown }).patch)
        : {}),
      status: DECISION_STATUS[b.decision],
      review_note: b.note ?? before.review_note,
      reviewed_by: req.user!.user_id,
      reviewed_at: new Date().toISOString(),
    },
  );
  await recordHistory(
    req.params.entryId,
    req.user!.user_id,
    `review:${b.decision}`,
    before,
    after,
  );
  await logActivity(req.user!.user_id, `dataset.${b.decision}`, {
    target_type: "dataset_entry",
    target_id: req.params.entryId,
  });
  if (b.decision === "approve") scheduleEmbedding();
  res.json({ entry: after! });
}
