import type { Request, Response } from "express";
import { sql } from "../../config/db.js";

export async function publicLanguages(_req: Request, res: Response) {
  const languages = await sql`SELECT language_code, name, region, description, status FROM languages
                              ORDER BY (status = 'live') DESC, (status = 'beta') DESC, name`;
  res.json({ languages });
}

export async function publicCourses(_req: Request, res: Response) {
  const courses = await sql`
    SELECT c.course_id, c.language_code, c.title, c.slug, c.description, c.course_type, c.category, c.level,
           c.estimated_days, c.cover_emoji, l.name AS language_name, l.status AS language_status,
           (SELECT count(*)::int FROM lessons ls JOIN units u ON u.unit_id = ls.unit_id WHERE u.course_id = c.course_id) AS lesson_count
    FROM courses c JOIN languages l USING (language_code) WHERE c.status = 'published' ORDER BY c.title`;
  res.json({ courses });
}

export async function publicCertificate(req: Request<{ id: string }>, res: Response) {
  const [certificate] = await sql`
    SELECT ce.certificate_id, ce.title, ce.final_score, ce.issued_at, ce.course_id,
           co.title AS course_title, co.cover_emoji, l.name AS language_name,
           COALESCE(u.display_name, u.username) AS display_name
    FROM certificates ce JOIN courses co ON co.course_id = ce.course_id
    JOIN languages l ON l.language_code = co.language_code JOIN users u ON u.user_id = ce.user_id
    WHERE ce.certificate_id = ${req.params.id}`;
  if (!certificate) return res.status(404).json({ message: "Certificate not found" });
  res.json({ certificate });
}
