import type { Request, Response } from "express";
import { sql } from "../../config/db.js";
import { getCourseTree } from "../../utils/courseTree.js";

export async function listLanguages(_req: Request, res: Response) {
  const languages = await sql`SELECT l.*, (SELECT count(*)::int FROM dataset_entries d WHERE d.language_code = l.language_code AND d.status = 'approved') AS approved_entries
                              FROM languages l ORDER BY (status = 'live') DESC, (status = 'beta') DESC, name`;
  res.json({ languages });
}

export async function listCourses(_req: Request, res: Response) {
  const courses = await sql`
    SELECT c.*, l.name AS language_name,
      (SELECT count(*)::int FROM lessons ls JOIN units u ON u.unit_id = ls.unit_id WHERE u.course_id = c.course_id) AS lesson_count,
      (SELECT count(*)::int FROM enrollments e WHERE e.course_id = c.course_id) AS enrolled_count
    FROM courses c JOIN languages l USING (language_code)
    ORDER BY c.status = 'archived', c.updated_at DESC`;
  res.json({ courses });
}

export async function getCourse(req: Request<{ courseId: string }>, res: Response) {
  const course = await getCourseTree(req.params.courseId);
  if (!course) return res.status(404).json({ message: "Course not found" });
  res.json({ course });
}

export async function listPersonas(_req: Request, res: Response) {
  const personas = await sql`SELECT * FROM personas ORDER BY status, name`;
  res.json({ personas });
}
