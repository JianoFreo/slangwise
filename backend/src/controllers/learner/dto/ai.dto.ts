import { z } from "zod";
import { REGISTERS, SPELLING_STYLES } from "../../admin/dto/course.dto.js";

export const TranslateSchema = z.object({
  text: z.string().trim().min(1).max(1000),
  source_lang: z.enum(["auto", "en", "tl", "ceb"]).default("auto"),
  target_language: z.string().min(1).default("tl-taglish"),
  register: z.enum(REGISTERS).default("taglish"),
  spelling_style: z.enum(SPELLING_STYLES).default("casual_chat"),
  talking_to: z.enum(["lola", "boss", "crush", "barkada", "customer"]).nullable().optional(),
  include_dated: z.boolean().optional(),
});
export const DetectSchema = z.object({ text: z.string().trim().min(1).max(1500), language_code: z.string().min(1).default("tl-taglish") });
export const NormalizeSchema = z.object({ text: z.string().trim().min(1).max(1000) });
export const LaughSchema = z.object({ context: z.string().trim().min(1).max(500), mood: z.string().trim().min(1).max(60) });

export namespace Translate {
  export type body = z.infer<typeof TranslateSchema>;
  export interface response { translation: string; alternatives: string[]; notes: string[]; examples_used: string[]; sources: { label: string; url: string }[] }
  export interface error { message: string }
}
export namespace Detect {
  export type body = z.infer<typeof DetectSchema>;
  export interface response { score: number; verdict: string; stiff_spans: { text: string; why: string; casual_rewrite: string }[] }
  export interface error { message: string }
}
export namespace Normalize {
  export type body = z.infer<typeof NormalizeSchema>;
  export interface response { detected_language: string; standard_form: string; meaning_en: string; tokens: { original: string; normalized: string; note: string }[] }
  export interface error { message: string }
}
export namespace Laugh {
  export type body = z.infer<typeof LaughSchema>;
  export interface response { laugh: string; meaning: string }
  export interface error { message: string }
}
