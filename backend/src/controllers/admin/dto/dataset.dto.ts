import { z } from "zod";
import { REGISTERS, SPELLING_STYLES } from "./course.dto.js";

export const BulkSchema = z.object({
  entry_ids: z.array(z.string().min(1)).min(1).max(500),
  action: z.enum(["approve", "reject", "stale", "pending_review"]),
  note: z.string().trim().max(500).optional(),
});
export const ImportSchema = z.object({
  filename: z.string().trim().min(1).max(200),
  format: z.enum(["csv", "json"]),
  content: z.string().min(1).max(1_800_000),
  default_language_code: z.string().optional(),
});
export const ExportQuery = z.object({ format: z.enum(["csv", "jsonl"]).default("csv"), language_code: z.string().optional() });

export const VotePairSchema = z.object({
  language_code: z.string().min(1),
  prompt_en: z.string().trim().min(1).max(300),
  option_a: z.string().trim().min(1).max(300),
  option_b: z.string().trim().min(1).max(300),
  source_a: z.enum(["textbook", "ai", "dataset", "learner"]).default("textbook"),
  source_b: z.enum(["textbook", "ai", "dataset", "learner"]).default("dataset"),
  linked_entry_id: z.string().nullable().optional(),
});
export const PromoteSchema = z.object({
  option: z.enum(["a", "b"]),
  register: z.enum(REGISTERS).default("casual"),
  spelling_style: z.enum(SPELLING_STYLES).default("casual_chat"),
});
export const PairStatusSchema = z.object({ status: z.enum(["open", "closed"]) });

export const UserListQuery = z.object({
  role: z.enum(["admin", "contributor", "learner"]).optional(),
  search: z.string().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30),
  offset: z.coerce.number().int().min(0).default(0),
});
export const UserUpdateSchema = z.object({
  role: z.enum(["admin", "contributor", "learner"]).optional(),
  contributor_languages: z.array(z.string().min(1)).max(20).optional(),
  account_status: z.enum(["active", "deactivated"]).optional(),
});
export const ActivityQuery = z.object({
  action: z.string().max(60).optional(),
  user_id: z.string().max(40).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export namespace ImportPreview {
  export type body = z.infer<typeof ImportSchema>;
  export interface rowError { row: number; message: string }
  export interface response { row_count: number; valid_count: number; errors: rowError[]; sample: Record<string, unknown>[] }
  export interface error { message: string }
}
