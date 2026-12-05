export interface ExerciseContent {
  options?: string[];
  answer?: string;
  accepted?: string[];
  explanation?: string;
  textbook?: string;
  totoo?: string;
  sentence?: string;
  speak_text?: string;
  gc_messages?: { from: string; text: string }[];
  reference?: string;
}

export const FREE_TEXT_TYPES = new Set(["fix_the_textbook", "translate_casual"]);

/** Lowercase, drop punctuation/emoji, collapse whitespace; keeps letters incl. ñ and digits. */
export const normalizeAnswer = (s: string) =>
  s.toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}\s'-]/gu, " ").replace(/\s+/g, " ").trim();

export function exactMatch(answer: string, content: ExerciseContent): boolean {
  const a = normalizeAnswer(answer);
  const candidates = [content.answer, ...(content.accepted ?? []), content.reference].filter(Boolean) as string[];
  return candidates.some((c) => normalizeAnswer(c) === a);
}

/** What the learner sees before answering: no answers, accepted variants or explanations. */
export function publicContent(type: string, content: ExerciseContent): ExerciseContent {
  const { options, sentence, speak_text, gc_messages, textbook } = content;
  return {
    options, sentence, speak_text, gc_messages,
    textbook: type === "fix_the_textbook" ? textbook : undefined,
  };
}
