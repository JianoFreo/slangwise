import { z } from "zod";
import { ENV } from "../../config/env.js";
import { callClaude } from "./client.js";
import { retrieveEntries, formatEntries } from "./retrieval.js";
import { baseSystemPrompt, wrapUser } from "./prompts.js";

export const NormalizeOut = z.object({
  detected_language: z.string().min(1),
  standard_form: z.string().min(1),
  meaning_en: z.string().min(1),
  tokens: z.array(z.object({ original: z.string(), normalized: z.string(), note: z.string().default("") })).max(60).default([]),
});

/** Decodes textspeak / slang / jejemon into standard spelling plus an English meaning. */
export async function normalize(userId: string, i: { text: string }) {
  const entries = await retrieveEntries({ query: i.text, languageCode: null, categories: ["spelling_variant", "slang", "particle"], includeDated: true, limit: 30 });
  const system = baseSystemPrompt({ region: "Metro Manila", languageName: "Taglish and other Philippine languages", register: "casual", spellingStyle: "standard", examples: formatEntries(entries) });
  return callClaude({
    feature: "normalize", userId, system, json: NormalizeOut, model: ENV.AI_FAST_MODEL, maxTokens: 2000,
    messages: [{
      role: "user",
      content: `Decode this message into standard spelling and explain it.
${wrapUser(i.text)}
Return JSON: {"detected_language": e.g. "Taglish (textspeak)" or "Bisaya", "standard_form": the message in standard spelling, "meaning_en": natural English meaning, "tokens": [{"original","normalized","note"} for each word or shortcut that changed]}`,
    }],
  });
}
