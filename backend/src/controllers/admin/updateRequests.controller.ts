import type { Request, Response } from "express";
import { z } from "zod";
import { sql, pool } from "../../config/db.js";
import { parseOr400, parsePatchOr400 } from "../../utils/validate.js";
import { updateRow } from "../../utils/patch.js";
import { logActivity } from "../../utils/activityLogger.js";
import { getCourseTree, publishProblems } from "../../utils/courseTree.js";
import { PersonaUpdateSchema } from "./dto/persona.dto.js";
import {
  CourseUpdateSchema, CourseStatusSchema, UnitSchema, LessonUpdateSchema, ExerciseSchema, OrderSchema, PathCoursesSchema,
  type UpdateCourseStatus,
} from "./dto/course.dto.js";

export async function updateCourse(req: Request<{ courseId: string }>, res: Response) {
  const b = parsePatchOr400(CourseUpdateSchema, req.body, res);
  if (!b) return;
  if (b.slug) {
    const [taken] = await sql`SELECT 1 FROM courses WHERE slug = ${b.slug} AND course_id <> ${req.params.courseId}`;
    if (taken) return res.status(409).json({ message: "Slug already used" });
  }
  const course = await updateRow("courses", "course_id", req.params.courseId, b);
  if (!course) return res.status(404).json({ message: "Course not found" });
  res.json({ course });
}

const TRANSITIONS: Record<string, string[]> = {
  draft: ["in_review", "archived"],
  in_review: ["draft", "published", "archived"],
  published: ["archived", "draft"],
  archived: ["draft"],
};

export async function updateCourseStatus(req: Request<UpdateCourseStatus.params, UpdateCourseStatus.response | UpdateCourseStatus.error, UpdateCourseStatus.body>, res: Response<UpdateCourseStatus.response | UpdateCourseStatus.error>) {
  const b = parseOr400(CourseStatusSchema, req.body, res);
  if (!b) return;
  const tree = await getCourseTree(req.params.courseId);
  if (!tree) return res.status(404).json({ message: "Course not found" });
  if (tree.status === b.status) return res.json({ course: tree });
  if (!TRANSITIONS[tree.status]?.includes(b.status)) {
    return res.status(409).json({ message: `Cannot move from ${tree.status} to ${b.status}` });
  }
  if (b.status === "published") {
    const problems = publishProblems(tree);
    if (problems.length) return res.status(422).json({ message: "Not ready to publish", problems });
  }
  const [course] = await sql`UPDATE courses SET status = ${b.status},
                               version = version + CASE WHEN ${b.status} = 'published' THEN 1 ELSE 0 END
                             WHERE course_id = ${req.params.courseId} RETURNING *`;
  await logActivity(req.user!.user_id, `course.${b.status}`, { target_type: "course", target_id: course.course_id, metadata: { version: course.version } });
  res.json({ course });
}

export async function updateUnit(req: Request<{ unitId: string }>, res: Response) {
  const b = parsePatchOr400(UnitSchema.partial(), req.body, res);
  if (!b) return;
  const unit = await updateRow("units", "unit_id", req.params.unitId, b);
  if (!unit) return res.status(404).json({ message: "Unit not found" });
  res.json({ unit });
}

export async function updateLesson(req: Request<{ lessonId: string }>, res: Response) {
  const b = parsePatchOr400(LessonUpdateSchema, req.body, res);
  if (!b) return;
  if (b.boss_persona_id) {
    const [p] = await sql`SELECT 1 FROM personas WHERE persona_id = ${b.boss_persona_id}`;
    if (!p) return res.status(400).json({ message: "Unknown persona" });
  }
  const lesson = await updateRow("lessons", "lesson_id", req.params.lessonId, b);
  if (!lesson) return res.status(404).json({ message: "Lesson not found" });
  res.json({ lesson });
}

export async function updateExercise(req: Request<{ exerciseId: string }>, res: Response) {
  const b = parseOr400(ExerciseSchema, req.body, res);
  if (!b) return;
  const [exercise] = await sql`
    UPDATE exercises SET type = ${b.type}, prompt = ${b.prompt}, content = ${JSON.stringify(b.content)}::jsonb,
      linked_entry_ids = ${b.linked_entry_ids}::text[],
      ai_graded = ${b.ai_graded ?? (b.type === "fix_the_textbook" || b.type === "translate_casual")}
    WHERE exercise_id = ${req.params.exerciseId} RETURNING *`;
  if (!exercise) return res.status(404).json({ message: "Exercise not found" });
  res.json({ exercise });
}

/** Reorder children: ids must be exactly the parent's children. One statement, atomic. */
async function reorder(table: "units" | "lessons" | "exercises", idCol: string, parentCol: string, parentId: string, ids: string[], res: Response) {
  const current = (await sql.query(`SELECT ${idCol} AS id FROM ${table} WHERE ${parentCol} = $1`, [parentId])).map((r) => r.id as string);
  if (current.length !== ids.length || !ids.every((id) => current.includes(id))) {
    return res.status(400).json({ message: "ids must list every child exactly once" });
  }
  await sql.query(
    `UPDATE ${table} t SET display_order = o.ord FROM unnest($1::text[]) WITH ORDINALITY AS o(id, ord) WHERE t.${idCol} = o.id`,
    [ids],
  );
  res.json({ ok: true });
}
export async function reorderUnits(req: Request<{ courseId: string }>, res: Response) {
  const b = parseOr400(OrderSchema, req.body, res);
  if (b) await reorder("units", "unit_id", "course_id", req.params.courseId, b.ids, res);
}
export async function reorderLessons(req: Request<{ unitId: string }>, res: Response) {
  const b = parseOr400(OrderSchema, req.body, res);
  if (b) await reorder("lessons", "lesson_id", "unit_id", req.params.unitId, b.ids, res);
}
export async function reorderExercises(req: Request<{ lessonId: string }>, res: Response) {
  const b = parseOr400(OrderSchema, req.body, res);
  if (b) await reorder("exercises", "exercise_id", "lesson_id", req.params.lessonId, b.ids, res);
}

/** Move a lesson to another unit (drag across units in the tree editor). */
export async function moveLesson(req: Request<{ lessonId: string }>, res: Response) {
  const b = parseOr400(z.object({ unit_id: z.string() }), req.body, res);
  if (!b) return;
  const [lesson] = await sql`
    UPDATE lessons SET unit_id = ${b.unit_id},
      display_order = COALESCE((SELECT max(display_order) + 1 FROM lessons WHERE unit_id = ${b.unit_id}), 1)
    WHERE lesson_id = ${req.params.lessonId}
      AND EXISTS (SELECT 1 FROM units u1 JOIN units u2 ON u1.course_id = u2.course_id
                  JOIN lessons l ON l.unit_id = u1.unit_id WHERE l.lesson_id = ${req.params.lessonId} AND u2.unit_id = ${b.unit_id})
    RETURNING *`;
  if (!lesson) return res.status(400).json({ message: "Lesson and unit must belong to the same course" });
  res.json({ lesson });
}

/** Replace the ordered course list of a full path (transaction: delete + insert). */
export async function setPathCourses(req: Request<{ courseId: string }>, res: Response) {
  const b = parseOr400(PathCoursesSchema, req.body, res);
  if (!b) return;
  const [path] = await sql`SELECT course_type FROM courses WHERE course_id = ${req.params.courseId}`;
  if (!path) return res.status(404).json({ message: "Path not found" });
  if (path.course_type !== "full_path") return res.status(400).json({ message: "Only full_path courses hold other courses" });
  if (b.course_ids.includes(req.params.courseId)) return res.status(400).json({ message: "A path cannot contain itself" });
  const valid = await sql`SELECT course_id FROM courses WHERE course_id = ANY(${b.course_ids}::text[]) AND course_type <> 'full_path'`;
  if (valid.length !== new Set(b.course_ids).size) return res.status(400).json({ message: "Unknown course, or a path inside a path" });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM path_courses WHERE path_course_id = $1", [req.params.courseId]);
    await client.query(
      `INSERT INTO path_courses (path_course_id, course_id, display_order)
       SELECT $1, id, ord FROM unnest($2::text[]) WITH ORDINALITY AS o(id, ord)`,
      [req.params.courseId, b.course_ids],
    );
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
  res.json({ ok: true });
}

export async function updateLanguage(req: Request<{ code: string }>, res: Response) {
  const b = parseOr400(z.object({ status: z.enum(["live", "beta", "coming_soon"]).optional(), description: z.string().max(500).optional(), name: z.string().min(1).optional() }), req.body, res);
  if (!b) return;
  const language = await updateRow("languages", "language_code", req.params.code, b);
  if (!language) return res.status(404).json({ message: "Language not found" });
  await logActivity(req.user!.user_id, "language.update", { target_type: "language", target_id: req.params.code, metadata: b });
  res.json({ language });
}

export async function updatePersona(req: Request<{ personaId: string }>, res: Response) {
  const b = parsePatchOr400(PersonaUpdateSchema, req.body, res);
  if (!b) return;
  const persona = await updateRow("personas", "persona_id", req.params.personaId, b);
  if (!persona) return res.status(404).json({ message: "Persona not found" });
  await logActivity(req.user!.user_id, "persona.update", { target_type: "persona", target_id: req.params.personaId });
  res.json({ persona });
}
