import type { Request, Response } from "express";
import { scheduleEmbedding } from "../../services/ai/embeddings.js";
import { sql } from "../../config/db.js";
import { parsePatchOr400 } from "../../utils/validate.js";
import { updateRow } from "../../utils/patch.js";
import { recordHistory } from "../../utils/datasetHistory.js";
import { canUseLanguage } from "./postRequests.controller.js";
import { EntryUpdateSchema } from "./dto/dataset.dto.js";

/**
 * Inline edit. Contributors: only their languages, cannot set status directly, and editing an approved
 * entry sends it back to review. Admins: may edit anything including status.
 */
export async function updateEntry(
  req: Request<{ entryId: string }>,
  res: Response,
) {
  const b = parsePatchOr400(EntryUpdateSchema, req.body, res);
  if (!b) return;
  const [before] =
    await sql`SELECT * FROM dataset_entries WHERE entry_id = ${req.params.entryId}`;
  if (!before) return res.status(404).json({ message: "Entry not found" });
  if (
    !canUseLanguage(req, before.language_code) ||
    (b.language_code && !canUseLanguage(req, b.language_code))
  ) {
    return res.status(403).json({ message: "Not one of your languages" });
  }
  const isAdmin = req.user!.role === "admin";
  const patch: Record<string, unknown> = { ...b };
  if (!isAdmin) {
    delete patch.status;
    if (before.status === "approved") patch.status = "pending_review";
  } else if (b.status === "approved" && before.status !== "approved") {
    patch.reviewed_by = req.user!.user_id;
    patch.reviewed_at = new Date().toISOString();
  }
  const after = await updateRow<Record<string, unknown>>(
    "dataset_entries",
    "entry_id",
    req.params.entryId,
    patch,
  );
  await recordHistory(
    req.params.entryId,
    req.user!.user_id,
    "edit",
    before,
    after,
  );
  scheduleEmbedding();
  res.json({ entry: after });
}
