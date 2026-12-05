import { z } from "zod";
import { ENV } from "../../config/env.js";
import { callClaude } from "./client.js";
import { retrieveEntries, styleAnchors, mergeEntries, formatEntries } from "./retrieval.js";
import { baseSystemPrompt, languageInfo, TALKING_TO, wrapUser } from "./prompts.js";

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
  const entries = mergeEntries(
    await retrieveEntries({ query: i.text, languageCode: i.target_language, register: i.register, spellingStyle: i.spelling_style, includeDated: i.include_dated, limit: 22 }),
    await styleAnchors(i.target_language, i.spelling_style),
  );
  const system = baseSystemPrompt({ region: lang.region, languageName: lang.name, register: i.register, spellingStyle: i.spelling_style, examples: formatEntries(entries) });
  const who = i.talking_to ? TALKING_TO[i.talking_to] ?? i.talking_to : "talking to a friend";
  const out = await callClaude({
    feature: "translate", userId, system, json: TranslateOut, maxTokens: 2000,
    messages: [{
      role: "user",
      content: `Translate this (${i.source_lang === "auto" ? "detect the source language" : `source: ${i.source_lang}`}) into ${lang.name}, ${who}.
Register: ${i.register}. Spelling style: ${i.spelling_style}${i.include_dated ? " (dated slang is allowed)" : " (avoid dated slang)"}.
${wrapUser(i.text)}
Return JSON: {"translation": string, "alternatives": [up to 3 other natural ways in the same style], "notes": [2-4 short notes on why these particles/words/spellings were chosen; cite entry ids like DS-000012 when an approved example guided you]}`,
    }],
  });
  return { ...out, model: ENV.AI_MODEL, examples_used: entries.map((e) => e.entry_id) };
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
