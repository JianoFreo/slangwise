import { z } from "zod";
import { callClaude, AiError } from "./client.js";
import { retrieveEntries, formatEntries } from "./retrieval.js";
import { baseSystemPrompt, languageInfo, learnerContext, wrapUser } from "./prompts.js";
import { liveUsage } from "../live/index.js";

export const GradeOut = z.object({
  is_correct: z.boolean(),
  tunog_tao_score: z.number().int().min(0).max(100),
  feedback: z.string().min(1).max(600),
});
export type AiGrade = z.infer<typeof GradeOut>;

/** Grades a free-text answer (accepted variants were already checked by the caller). Returns null if AI is unavailable. */
export async function aiGradeFreeText(a: {
  user_id: string; type: string; prompt: string; answer: string; reference: string | null; textbook: string | null; language_code: string;
}): Promise<AiGrade | null> {
  try {
    const lang = await languageInfo(a.language_code);
    const [entries, live] = await Promise.all([
      retrieveEntries({ query: `${a.reference ?? ""} ${a.answer}`, languageCode: a.language_code, limit: 14 }),
      liveUsage(a.answer, a.language_code, true),
    ]);
    const system = baseSystemPrompt({ region: lang.region, languageName: lang.name, register: "casual", spellingStyle: "casual_chat", examples: formatEntries(entries) })
      + await learnerContext(a.user_id) + live.prompt;
    return await callClaude({
      feature: "grade", userId: a.user_id, system, json: GradeOut, maxTokens: 1200,
      messages: [{
        role: "user",
        content: `Grade a learner's answer to a "${a.type === "fix_the_textbook" ? "fix the textbook line" : "translate casually"}" exercise.
Exercise: ${a.prompt}
${a.textbook ? `Textbook line: ${a.textbook}\n` : ""}Reference natural answer: ${a.reference ?? "(none)"}
Learner answer: ${wrapUser(a.answer)}
Mark is_correct=true if the meaning is right AND it sounds like something a real person would say in this situation (spelling variations and other natural phrasings are fine; it does not need to match the reference).
tunog_tao_score: 0-100 naturalness. feedback: 1-2 friendly sentences (in the explanation language from the learner profile): what worked, and a more natural version if needed.
Return JSON: {"is_correct": bool, "tunog_tao_score": int, "feedback": string}`,
      }],
    });
  } catch (e) {
    if (e instanceof AiError) return null;
    throw e;
  }
}
