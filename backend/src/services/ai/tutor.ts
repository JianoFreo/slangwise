import { z } from "zod";
import { callClaude } from "./client.js";
import { retrieveEntries, styleAnchors, mergeEntries, formatEntries } from "./retrieval.js";
import { baseSystemPrompt, languageInfo, learnerContext, wrapUser } from "./prompts.js";
import { liveUsage } from "../live/index.js";

export interface PersonaRow {
  persona_id: string; name: string; language_code: string; register: string; spelling_style: string;
  system_prompt: string; scenario: string;
}
export interface Turn { sender: "user" | "persona"; text: string }

export const TutorOut = z.object({
  reply: z.string().min(1).max(1200),
  tunog_tao_score: z.number().int().min(0).max(100),
  what_sounded_natural: z.string().max(400).default(""),
  what_sounded_textbook: z.string().max(400).default(""),
  better_version: z.string().max(600).default(""),
});
export type TutorOut = z.infer<typeof TutorOut>;

async function personaSystem(p: PersonaRow, query: string, userId: string, liveText = query) {
  const lang = await languageInfo(p.language_code);
  const [found, anchors, live] = await Promise.all([
    retrieveEntries({ query, languageCode: p.language_code, register: p.register, spellingStyle: p.spelling_style, limit: 18 }),
    styleAnchors(p.language_code, p.spelling_style, 6),
    liveUsage(liveText, p.language_code, true),
  ]);
  const entries = mergeEntries(found, anchors);
  return `${baseSystemPrompt({ region: lang.region, languageName: lang.name, register: p.register, spellingStyle: p.spelling_style, examples: formatEntries(entries) })}

## Your character
You are playing ${p.name}. ${p.system_prompt}
Scenario: ${p.scenario}
Stay in character in "reply". Keep replies short like real chat (1-3 short messages). Never switch to formal textbook language.
Chat like a real person, not a caricature:
- React to what the learner actually said: answer their question, follow up on their news, keep the scenario moving. Never reply with a random catchphrase.
- Use only ${lang.name}. No words from other Philippine languages (e.g. no Bisaya "dili", "unsa", "ganahan" in Tagalog/Taglish, and no Tagalog in Bisaya chats unless code-switching is the point).
- Use an emoji now and then, the way people really text: roughly one reply in three, where it fits the feeling (funny, excited, annoyed, touched). One emoji per reply at most, never in two replies in a row, and pick a different one each time. Never repeat the same slang word or catchphrase you used in your last few messages.
- Vary your wording; don't open every message the same way.

## Your second job: silent coach
Separately from the reply, rate ONLY the learner's latest message for how natural it sounds in this situation (Tunog Tao score 0-100, 100 = sounds like a native speaker in this exact chat). Be encouraging but honest.
Scoring guide:
- Short, casual texts are normal in real chats. "g", "cge", "sige", "omsim", "hello?", "nasan na kayo?" are what natives actually type: score them 80-100 when they fit the moment. Never mark a message down just for being short, lowercase or abbreviated.
- 60-79: understandable and fine, but a native would phrase it a bit differently (say how).
- Below 60: only for stiff textbook phrasing, the wrong register for this person (e.g. formal po with your barkada), wrong meaning, or mostly English when the chat is in ${lang.name}.${await learnerContext(userId)}${live.prompt}`;
}

const transcript = (p: PersonaRow, turns: Turn[]) =>
  turns.slice(-20).map((t) => `${t.sender === "persona" ? p.name : "Learner"}: ${t.text}`).join("\n") || "(no messages yet)";

/** Persona reply + per-message coaching in one call. */
export async function personaTurn(userId: string, p: PersonaRow, history: Turn[], userText: string): Promise<TutorOut> {
  const system = await personaSystem(p, `${userText} ${history.slice(-3).map((t) => t.text).join(" ")}`, userId, userText); // live lookup: the learner's own words
  return callClaude({
    feature: "tutor", userId, system, json: TutorOut, maxTokens: 1500,
    messages: [{
      role: "user",
      content: `Conversation so far:
${transcript(p, history)}

Learner's new message:
${wrapUser(userText)}

Return JSON: {"reply": your in-character reply as ${p.name}, "tunog_tao_score": int 0-100 for the learner's new message, "what_sounded_natural": short note (or ""), "what_sounded_textbook": short note on anything stiff (or ""), "better_version": a more natural way the learner could have said it, in the same spelling style}`,
    }],
  });
}

export const BossOut = z.object({ final_score: z.number().int().min(0).max(100), summary: z.string().min(1).max(800) });

/** Holistic grade for a finished boss conversation. "passed" is decided by the server, not the model. */
export async function gradeBoss(userId: string, p: PersonaRow, turns: Turn[], passScore: number) {
  const system = await personaSystem(p, turns.filter((t) => t.sender === "user").map((t) => t.text).join(" "), userId);
  return callClaude({
    feature: "grade", userId, system, json: BossOut, maxTokens: 1200, effort: "medium",
    messages: [{
      role: "user",
      content: `Step out of character. The boss conversation below is over. Grade the LEARNER's overall performance.
${transcript(p, turns)}

final_score 0-100: how natural, situation-appropriate and fluent the learner sounded across the whole chat (particles, register, spelling style, staying in the conversation). The pass mark is ${passScore}.
summary: 2-3 sentences in light Taglish + English: what they nailed, and one thing to improve.
Return JSON: {"final_score": int, "summary": string}`,
    }],
  });
}
