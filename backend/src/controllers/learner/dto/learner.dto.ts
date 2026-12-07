import { z } from "zod";

export const AttemptSchema = z.object({ answer: z.string().trim().min(1).max(500) });
export const CompleteLessonSchema = z.object({ attempt_ids: z.array(z.string()).max(100) });
export const ProfileUpdateSchema = z.object({
  display_name: z.string().trim().min(1).max(60).optional(),
  learning_goal: z.enum(["family", "partner", "travel", "work", "roots", "fun"]).optional(),
  home_language: z.string().max(40).nullable().optional(),
  learning_language: z.string().min(1).max(40).optional(),
  onboarded: z.boolean().optional(),
});

export namespace AttemptExercise {
  export type params = { exerciseId: string };
  export type body = z.infer<typeof AttemptSchema>;
  export interface response {
    attempt_id: string;
    is_correct: boolean;
    tunog_tao_score: number | null;
    feedback: string | null;
    explanation: string | null;
    correct_answer: string | null;
    textbook: string | null;
    totoo: string | null;
    graded_by: "exact" | "ai" | "rule";
  }
  export interface error { message: string }
}
export namespace CompleteLesson {
  export type params = { lessonId: string };
  export type body = z.infer<typeof CompleteLessonSchema>;
  export interface response {
    score: number; passed: boolean; xp_earned: number; total_xp: number; streak_days: number; streak_extended: boolean;
    new_badges: Record<string, unknown>[]; course_completed: boolean; certificate: Record<string, unknown> | null;
  }
  export interface error { message: string }
}

export const SuggestionSchema = z.object({
  language_code: z.string().min(1),
  text: z.string().trim().min(1).max(300),
  meaning_en: z.string().trim().max(300).optional(),
  original: z.string().trim().max(500).optional(),
  context: z.string().trim().max(800).optional(),
});
