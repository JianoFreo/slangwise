import { z } from "zod";
import { ENV } from "../../config/env.js";
import { activeModel, callClaude } from "./client.js";
import { retrieveEntries, styleAnchors, mergeEntries, formatEntries } from "./retrieval.js";
import { baseSystemPrompt, languageInfo, TALKING_TO, wrapUser } from "./prompts.js";
import { liveUsage } from "../live/index.js";

export const TranslateOut = z.object({
  translation: z.string().min(1),
  alternatives: z.array(z.string()).max(5).default([]),
  notes: z.array(z.string()).max(8).default([]),
});
export type TranslateOut = z.infer<typeof TranslateOut>;

export async function translate(userId: string, i: {
  text: string; source_lang: string; target_language: string; register: string; spelling_style: string; talking_to?: string | null; include_dated?: boolean;
}) {
  const lang = await languageInfo(i.target_language);
  const [found, anchors, live] = await Promise.all([
    retrieveEntries({ query: i.text, languageCode: i.target_language, register: i.register, spellingStyle: i.spelling_style, includeDated: i.include_dated, limit: 22 }),
    styleAnchors(i.target_language, i.spelling_style),
    liveUsage(i.text, i.target_language, i.source_lang === i.target_language),
  ]);
  const entries = mergeEntries(found, anchors);
  const system = baseSystemPrompt({ region: lang.region, languageName: lang.name, register: i.register, spellingStyle: i.spelling_style, examples: formatEntries(entries) }) + live.prompt;
  const who = i.talking_to ? TALKING_TO[i.talking_to] ?? i.talking_to : "talking to a friend";
  const tagalog = i.target_language.startsWith("tl");
  const rules = `Rules: the translation MUST be in ${lang.name}, never the source sentence copied back or lightly respelled. Keep the exact meaning (same tense, who, where, when).${tagalog
    ? " Use Tagalog grammar, verbs, pronouns and particles (hindi/di, ako/ko, ka/mo, siya, tayo, na, pa, lang, naman, ba, yung, sa, dun). English is allowed only for nouns and tech words, and in Taglish for some verbs (mag-/i-/na- + English)."
    : ""}`;
  const ask = (extra = "") => callClaude({
    feature: "translate", userId, system, json: TranslateOut, maxTokens: 2000,
    messages: [{
      role: "user",
      content: `${rules}${extra}
Translate this (${i.source_lang === "auto" ? "detect the source language" : `source: ${i.source_lang}`}) into ${lang.name}, ${who}.
Register: ${i.register}. Spelling style: ${i.spelling_style}${i.include_dated ? " (dated slang is allowed)" : " (avoid dated slang)"}.
${wrapUser(i.text)}
Return JSON: {"translation": string, "alternatives": [up to 3 other natural ways in the same style], "notes": [2-4 short notes on why these particles/words/spellings were chosen; cite entry ids like DS-000012 when an approved example guided you]}`,
    }],
  });
  let out = await ask();
  // small local models sometimes echo the English back: retry once with the mistake spelled out
  if (i.source_lang !== i.target_language && notTranslated(i.text, out.translation, tagalog)) {
    out = await ask(`
Your previous answer "${out.translation}" was not in ${lang.name}. Translate it properly this time.`);
  }
  return { ...out, model: activeModel(), examples_used: entries.map((e) => e.entry_id), sources: live.sources };
}

const TAGALOG_WORDS = /\b(hindi|di|ako|ko|ka|mo|ikaw|siya|sya|tayo|kami|kayo|sila|na|pa|lang|naman|ba|yung|ang|ng|sa|dun|doon|dito|bukas|mamaya|ngayon|kasi|talaga|po|ano|pano|paano|wala|meron|may|gusto|tara|sige|oo)\b/i;
const squash = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");

/** True when the output is just the input again, or (for Tagalog targets) has no Tagalog words at all. */
function notTranslated(input: string, output: string, tagalog: boolean) {
  const a = squash(input), b = squash(output);
  if (a && (a === b || (b.length > 0 && a.length > 0 && (a.includes(b) || b.includes(a)) && Math.abs(a.length - b.length) < 6))) return true;
  return tagalog && !TAGALOG_WORDS.test(output);
}

export const LaughOut = z.object({ laugh: z.string().min(1).max(80), meaning: z.string().min(1) });

export async function laugh(userId: string, i: { context: string; mood: string }) {
  const entries = await retrieveEntries({ query: `${i.context} ${i.mood} laugh`, languageCode: "tl-taglish", categories: ["laugh"], limit: 12 });
  const lang = await languageInfo("tl-taglish");
  const system = baseSystemPrompt({ region: lang.region, languageName: lang.name, register: "taglish", spellingStyle: "casual_chat", examples: formatEntries(entries) });
  return callClaude({
    feature: "laugh", userId, system, json: LaughOut, model: ENV.AI_FAST_MODEL, maxTokens: 600,
    messages: [{
      role: "user",
      content: `Pick the laugh a Filipino would type here (haha, hehe, HAHAHA, HSHAHSHA, 😭😭, charot, or similar).
Situation: ${wrapUser(i.context)}
Mood: ${i.mood}
Return JSON: {"laugh": the exact laugh to type, "meaning": one or two sentences on what this laugh signals and why it fits}`,
    }],
  });
}
