import { z } from "zod";
import { REGISTERS, SPELLING_STYLES } from "./course.dto.js";

export const PersonaSchema = z.object({
  name: z.string().trim().min(1).max(60),
  language_code: z.string().min(1),
  register: z.enum(REGISTERS).default("taglish"),
  spelling_style: z.enum(SPELLING_STYLES).default("casual_chat"),
  system_prompt: z.string().trim().min(20).max(4000),
  scenario: z.string().trim().min(5).max(600),
  opening_line: z.string().trim().max(400).nullable().optional(),
  avatar_emoji: z.string().min(1).max(16).default("🙂"),
  status: z.enum(["active", "inactive"]).default("active"),
});
export const PersonaUpdateSchema = PersonaSchema.partial();
