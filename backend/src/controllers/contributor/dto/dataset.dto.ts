import { z } from "zod";
import { REGISTERS, SPELLING_STYLES } from "../../admin/dto/course.dto.js";

export const CATEGORIES = ["phrase", "slang", "particle", "spelling_variant", "laugh", "hidden_meaning", "code_switch", "example_dialogue"] as const;
export const ENTRY_STATUSES = ["draft", "pending_review", "approved", "rejected", "stale"] as const;
export const SLANG_STATUSES = ["current", "dated", "ironic", "na"] as const;
export const SOURCES = ["admin", "contributor", "import", "ai_draft", "learner_suggestion"] as const;

export const EntryFields = z.object({
  language_code: z.string().min(1),
  text: z.string().trim().min(1).max(500),
  standard_form: z.string().trim().max(500).nullable().optional(),
  meaning_en: z.string().trim().max(500).nullable().optional(),
  register: z.enum(REGISTERS).default("casual"),
  spelling_style: z.enum(SPELLING_STYLES).default("standard"),
  category: z.enum(CATEGORIES),
  context: z.string().trim().max(500).nullable().optional(),
  tags: z.array(z.string().trim().toLowerCase().min(1).max(40)).max(20).default([]),
  slang_status: z.enum(SLANG_STATUSES).default("na"),
});
export const EntryUpdateSchema = EntryFields.partial().extend({ status: z.enum(ENTRY_STATUSES).optional(), review_note: z.string().max(500).nullable().optional() });

export const EntryListQuery = z.object({
  language_code: z.string().optional(),
  status: z.enum(ENTRY_STATUSES).optional(),
  category: z.enum(CATEGORIES).optional(),
  register: z.enum(REGISTERS).optional(),
  spelling_style: z.enum(SPELLING_STYLES).optional(),
  slang_status: z.enum(SLANG_STATUSES).optional(),
  source: z.enum(SOURCES).optional(),
  search: z.string().max(200).optional(),
  ids: z.string().max(5000).optional(),
  created_by_me: z.enum(["true", "false"]).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export namespace ListEntries {
  export type query = z.infer<typeof EntryListQuery>;
  export interface response { entries: Record<string, unknown>[]; total: number }
  export interface error { message: string }
}

export const ReviewSchema = z.object({
  decision: z.enum(["approve", "reject", "stale", "pending_review"]),
  note: z.string().trim().max(500).optional(),
  patch: EntryFields.partial().optional(),
});
export const CreateEntrySchema = EntryFields.extend({ status: z.enum(["pending_review", "approved", "draft"]).optional() });

export namespace ReviewEntry {
  export type params = { entryId: string };
  export type body = z.infer<typeof ReviewSchema>;
  export interface response { entry: Record<string, unknown> }
  export interface error { message: string }
}
