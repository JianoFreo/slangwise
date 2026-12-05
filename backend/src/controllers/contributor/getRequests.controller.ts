import type { Request, Response } from "express";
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
