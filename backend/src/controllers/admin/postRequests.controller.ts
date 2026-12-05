import type { Request, Response } from "express";
import { sql } from "../../config/db.js";
import { parseOr400 } from "../../utils/validate.js";
import { logActivity } from "../../utils/activityLogger.js";
import { PersonaSchema } from "./dto/persona.dto.js";
import { CourseCreateSchema, UnitSchema, LessonSchema, ExerciseSchema, type CreateCourse, type CreateExercise } from "./dto/course.dto.js";

const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").slice(0, 70);

export async function createCourse(req: Request<{}, CreateCourse.response | CreateCourse.error, CreateCourse.body>, res: Response<CreateCourse.response | CreateCourse.error>) {
  const b = parseOr400(CourseCreateSchema, req.body, res);
  if (!b) return;
  const [lang] = await sql`SELECT 1 FROM languages WHERE language_code = ${b.language_code}`;
  if (!lang) return res.status(400).json({ message: "Unknown language" });
  let slug = b.slug ?? slugify(b.title);
  const [taken] = await sql`SELECT 1 FROM courses WHERE slug = ${slug}`;
  if (taken) slug = `${slug}-${Date.now().toString(36)}`;
  const [course] = await sql`
    INSERT INTO courses (language_code, title, slug, description, course_type, category, level, estimated_days, cover_emoji, certificate_title, created_by)
    VALUES (${b.language_code}, ${b.title}, ${slug}, ${b.description ?? null}, ${b.course_type}, ${b.category}, ${b.level},
            ${b.estimated_days}, ${b.cover_emoji}, ${b.certificate_title ?? null}, ${req.user!.user_id})
    RETURNING *`;
  await logActivity(req.user!.user_id, "course.create", { target_type: "course", target_id: course.course_id });
  res.status(201).json({ course });
}

export async function createUnit(req: Request<{ courseId: string }>, res: Response) {
  const b = parseOr400(UnitSchema, req.body, res);
  if (!b) return;
  const [unit] = await sql`
    INSERT INTO units (course_id, title, situation, display_order)
    SELECT course_id, ${b.title}, ${b.situation ?? null},
           COALESCE((SELECT max(display_order) + 1 FROM units WHERE course_id = ${req.params.courseId}), 1)
    FROM courses WHERE course_id = ${req.params.courseId} RETURNING *`;
  if (!unit) return res.status(404).json({ message: "Course not found" });
  res.status(201).json({ unit: { ...unit, lessons: [] } });
}

export async function createLesson(req: Request<{ unitId: string }>, res: Response) {
  const b = parseOr400(LessonSchema, req.body, res);
  if (!b) return;
  const [lesson] = await sql`
    INSERT INTO lessons (unit_id, title, intro_md, xp_reward, is_boss, boss_persona_id, boss_pass_score, boss_min_turns, display_order)
    SELECT unit_id, ${b.title}, ${b.intro_md ?? null}, ${b.xp_reward}, ${b.is_boss}, ${b.boss_persona_id ?? null},
           ${b.boss_pass_score}, ${b.boss_min_turns},
           COALESCE((SELECT max(display_order) + 1 FROM lessons WHERE unit_id = ${req.params.unitId}), 1)
    FROM units WHERE unit_id = ${req.params.unitId} RETURNING *`;
  if (!lesson) return res.status(404).json({ message: "Unit not found" });
  res.status(201).json({ lesson: { ...lesson, exercises: [] } });
}

export async function createExercise(req: Request<CreateExercise.params, CreateExercise.response | CreateExercise.error, CreateExercise.body>, res: Response<CreateExercise.response | CreateExercise.error>) {
  const b = parseOr400(ExerciseSchema, req.body, res);
  if (!b) return;
  const aiGraded = b.ai_graded ?? (b.type === "fix_the_textbook" || b.type === "translate_casual");
  const [exercise] = await sql`
    INSERT INTO exercises (lesson_id, type, prompt, content, linked_entry_ids, ai_graded, display_order)
    SELECT lesson_id, ${b.type}, ${b.prompt}, ${JSON.stringify(b.content)}::jsonb, ${b.linked_entry_ids}::text[], ${aiGraded},
           COALESCE((SELECT max(display_order) + 1 FROM exercises WHERE lesson_id = ${req.params.lessonId}), 1)
    FROM lessons WHERE lesson_id = ${req.params.lessonId} RETURNING *`;
  if (!exercise) return res.status(404).json({ message: "Lesson not found" });
  res.status(201).json({ exercise });
}

export async function createPersona(req: Request, res: Response) {
  const b = parseOr400(PersonaSchema, req.body, res);
  if (!b) return;
  const [persona] = await sql`
    INSERT INTO personas (name, language_code, register, spelling_style, system_prompt, scenario, opening_line, avatar_emoji, status)
    VALUES (${b.name}, ${b.language_code}, ${b.register}, ${b.spelling_style}, ${b.system_prompt}, ${b.scenario},
            ${b.opening_line ?? null}, ${b.avatar_emoji}, ${b.status})
    RETURNING *`;
  await logActivity(req.user!.user_id, "persona.create", { target_type: "persona", target_id: persona.persona_id });
  res.status(201).json({ persona });
}

/** "Test chat" sandbox: a throwaway session owned by the admin; uses the normal chat endpoints. */
export async function createPersonaSandbox(req: Request<{ personaId: string }>, res: Response) {
  const [s] = await sql`
    WITH s AS (INSERT INTO chat_sessions (user_id, persona_id, is_sandbox)
               SELECT ${req.user!.user_id}, persona_id, TRUE FROM personas WHERE persona_id = ${req.params.personaId}
               RETURNING session_id, persona_id),
    m AS (INSERT INTO chat_messages (session_id, sender, text)
          SELECT s.session_id, 'persona', p.opening_line FROM s JOIN personas p USING (persona_id) WHERE p.opening_line IS NOT NULL)
    SELECT session_id FROM s`;
  if (!s) return res.status(404).json({ message: "Persona not found" });
  res.status(201).json({ session_id: s.session_id });
}
