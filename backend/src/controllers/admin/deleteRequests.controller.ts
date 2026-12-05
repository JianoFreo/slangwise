import type { Request, Response } from "express";
import { sql } from "../../config/db.js";
import { logActivity } from "../../utils/activityLogger.js";

export async function deleteCourse(req: Request<{ courseId: string }>, res: Response) {
  const [c] = await sql`SELECT status, (SELECT count(*)::int FROM enrollments WHERE course_id = ${req.params.courseId}) AS enrolled,
                               (SELECT count(*)::int FROM certificates WHERE course_id = ${req.params.courseId}) AS certs
                        FROM courses WHERE course_id = ${req.params.courseId}`;
  if (!c) return res.status(404).json({ message: "Course not found" });
  if (c.enrolled > 0 || c.certs > 0) return res.status(409).json({ message: "Learners are enrolled. Archive it instead." });
  await sql`DELETE FROM courses WHERE course_id = ${req.params.courseId}`;
  await logActivity(req.user!.user_id, "course.delete", { target_type: "course", target_id: req.params.courseId });
  res.json({ ok: true });
}
export async function deleteUnit(req: Request<{ unitId: string }>, res: Response) {
  const r = await sql`DELETE FROM units WHERE unit_id = ${req.params.unitId} RETURNING unit_id`;
  if (!r.length) return res.status(404).json({ message: "Unit not found" });
  res.json({ ok: true });
}
export async function deleteLesson(req: Request<{ lessonId: string }>, res: Response) {
  const r = await sql`DELETE FROM lessons WHERE lesson_id = ${req.params.lessonId} RETURNING lesson_id`;
  if (!r.length) return res.status(404).json({ message: "Lesson not found" });
  res.json({ ok: true });
}
export async function deleteExercise(req: Request<{ exerciseId: string }>, res: Response) {
  const r = await sql`DELETE FROM exercises WHERE exercise_id = ${req.params.exerciseId} RETURNING exercise_id`;
  if (!r.length) return res.status(404).json({ message: "Exercise not found" });
  res.json({ ok: true });
}
