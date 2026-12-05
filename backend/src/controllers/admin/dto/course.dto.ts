import { z } from "zod";

export const REGISTERS = ["formal", "casual", "taglish", "genz"] as const;
export const SPELLING_STYLES = ["standard", "casual_chat", "textspeak", "genz", "tita_fb", "lolo_caps", "jejemon"] as const;
export const EXERCISE_TYPES = [
  "textbook_vs_totoo", "fix_the_textbook", "fill_particle", "decode_text", "reply_to_gc",
  "hidden_meaning", "pick_the_laugh", "listen_and_choose", "translate_casual",
] as const;
export const COURSE_STATUSES = ["draft", "in_review", "published", "archived"] as const;

export const CourseCreateSchema = z.object({
  language_code: z.string().min(1),
  title: z.string().trim().min(2).max(120),
  slug: z.string().trim().regex(/^[a-z0-9-]+$/, "lowercase letters, numbers and dashes").min(2).max(80).optional(),
  description: z.string().max(1000).nullable().optional(),
  course_type: z.enum(["full_path", "language_track", "mini_course"]).default("mini_course"),
  category: z.enum(["survival", "relationships", "modern", "culture", "work"]).default("survival"),
  level: z.enum(["turista", "balikbayan", "kapitbahay", "barkada", "pinoy_na_pinoy"]).default("turista"),
  estimated_days: z.number().int().min(1).max(365).default(7),
  cover_emoji: z.string().min(1).max(16).default("🛺"),
  certificate_title: z.string().max(120).nullable().optional(),
});
export const CourseUpdateSchema = CourseCreateSchema.partial();
export const CourseStatusSchema = z.object({ status: z.enum(COURSE_STATUSES) });

export const UnitSchema = z.object({
  title: z.string().trim().min(1).max(120),
  situation: z.string().max(120).nullable().optional(),
});
export const LessonSchema = z.object({
  title: z.string().trim().min(1).max(120),
  intro_md: z.string().max(5000).nullable().optional(),
  xp_reward: z.number().int().min(0).max(500).default(10),
  is_boss: z.boolean().default(false),
  boss_persona_id: z.string().nullable().optional(),
  boss_pass_score: z.number().int().min(1).max(100).default(70),
  boss_min_turns: z.number().int().min(1).max(30).default(4),
});
export const LessonUpdateSchema = LessonSchema.partial();

export const ExerciseContentSchema = z.object({
  options: z.array(z.string().min(1)).max(8).optional(),
  answer: z.string().optional(),
  accepted: z.array(z.string().min(1)).optional(),
  explanation: z.string().optional(),
  textbook: z.string().optional(),
  totoo: z.string().optional(),
  sentence: z.string().optional(),
  speak_text: z.string().optional(),
  gc_messages: z.array(z.object({ from: z.string().min(1), text: z.string().min(1) })).optional(),
  reference: z.string().optional(),
});

const FREE = new Set(["fix_the_textbook", "translate_casual"]);
export const ExerciseSchema = z
  .object({
    type: z.enum(EXERCISE_TYPES),
    prompt: z.string().trim().min(1).max(1000),
    content: ExerciseContentSchema,
    linked_entry_ids: z.array(z.string()).default([]),
    ai_graded: z.boolean().optional(),
  })
  .superRefine((ex, ctx) => {
    const c = ex.content;
    if (FREE.has(ex.type)) {
      if (!c.reference && !(c.accepted?.length)) ctx.addIssue({ code: "custom", path: ["content", "reference"], message: "free-text exercises need a reference answer or accepted variants" });
      if (ex.type === "fix_the_textbook" && !c.textbook) ctx.addIssue({ code: "custom", path: ["content", "textbook"], message: "required" });
    } else {
      if (!c.options || c.options.length < 2) ctx.addIssue({ code: "custom", path: ["content", "options"], message: "at least 2 options" });
      if (!c.answer || !c.options?.includes(c.answer)) ctx.addIssue({ code: "custom", path: ["content", "answer"], message: "answer must be one of the options" });
      if (ex.type === "fill_particle" && !c.sentence?.includes("___")) ctx.addIssue({ code: "custom", path: ["content", "sentence"], message: "sentence must contain ___" });
      if (ex.type === "listen_and_choose" && !c.speak_text) ctx.addIssue({ code: "custom", path: ["content", "speak_text"], message: "required" });
      if (ex.type === "reply_to_gc" && !c.gc_messages?.length) ctx.addIssue({ code: "custom", path: ["content", "gc_messages"], message: "add at least one GC message" });
    }
  });

export const OrderSchema = z.object({ ids: z.array(z.string()).min(1) });
export const PathCoursesSchema = z.object({ course_ids: z.array(z.string()) });

export namespace CreateCourse {
  export type body = z.infer<typeof CourseCreateSchema>;
  export interface response { course: Record<string, unknown> }
  export interface error { message: string }
}
export namespace UpdateCourseStatus {
  export interface params { courseId: string }
  export type body = z.infer<typeof CourseStatusSchema>;
  export interface response { course: Record<string, unknown> }
  export interface error { message: string; problems?: string[] }
}
export namespace CreateExercise {
  export interface params { lessonId: string }
  export type body = z.infer<typeof ExerciseSchema>;
  export interface response { exercise: Record<string, unknown> }
  export interface error { message: string }
}
