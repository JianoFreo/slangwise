import { z } from "zod";
import { callClaude } from "./client.js";
import { retrieveEntries, formatEntries } from "./retrieval.js";
import { baseSystemPrompt, languageInfo, wrapUser } from "./prompts.js";
import { liveUsage } from "../live/index.js";

export const DetectOut = z.object({
  score: z.number().int().min(0).max(100),
  verdict: z.string().min(1),
  stiff_spans: z.array(z.object({ text: z.string(), why: z.string(), casual_rewrite: z.string() })).max(10).default([]),
});

/** "Tunog AI ba?": score = how human/natural it sounds (100 = totally tunog tao, 0 = robot textbook). */
export async function detect(userId: string, i: { text: string; language_code: string }) {
  const lang = await languageInfo(i.language_code);
  const [entries, live] = await Promise.all([
    retrieveEntries({ query: i.text, languageCode: i.language_code, limit: 18 }),
    liveUsage(i.text, i.language_code, true),
  ]);
  const system = baseSystemPrompt({ region: lang.region, languageName: lang.name, register: "casual", spellingStyle: "casual_chat", examples: formatEntries(entries) }) + live.prompt;
  return callClaude({
    feature: "detect", userId, system, json: DetectOut, maxTokens: 2000,
    messages: [{
      role: "user",
      content: `Rate how natural this ${lang.name} text sounds for casual everyday use, like a real person typed it.
${wrapUser(i.text)}
Score 0-100 where 100 = completely natural (tunog tao) and 0 = stiff textbook or machine translation (tunog AI).
Find each stiff span: quote it exactly as it appears in the text, say why it sounds stiff, and give a casual rewrite.
Return JSON: {"score": int, "verdict": short Taglish verdict like "Tunog tao! 👍" or "Medyo tunog AI 🤖", "stiff_spans": [{"text","why","casual_rewrite"}]}`,
    }],
  });
}
