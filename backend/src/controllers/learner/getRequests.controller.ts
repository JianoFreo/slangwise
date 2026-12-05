import type { Request, Response } from "express";
import { sql } from "../../config/db.js";
import { lessonAccess } from "../../utils/progress.js";
import { publicContent } from "../../utils/grading.js";
import { levelForXp } from "../../utils/xp.js";
import { SAFE_USER_COLUMNS } from "../auth/postRequests.controller.js";

export async function listCatalog(req: Request, res: Response) {
  const courses = await sql`
    SELECT c.course_id, c.language_code, c.title, c.slug, c.description, c.course_type, c.category, c.level,
           c.estimated_days, c.cover_emoji, c.certificate_title, c.status, c.version,
           l.name AS language_name, l.status AS language_status,
           e.status AS enrollment_status, (e.user_id IS NOT NULL) AS enrolled,
           (SELECT count(*)::int FROM lessons ls JOIN units u ON u.unit_id = ls.unit_id WHERE u.course_id = c.course_id) AS lesson_count,
           (SELECT count(*)::int FROM lessons ls JOIN units u ON u.unit_id = ls.unit_id
              JOIN lesson_progress lp ON lp.lesson_id = ls.lesson_id AND lp.user_id = ${req.user!.user_id} AND lp.status = 'completed'
            WHERE u.course_id = c.course_id) AS completed_count
    FROM courses c JOIN languages l USING (language_code)
    LEFT JOIN enrollments e ON e.course_id = c.course_id AND e.user_id = ${req.user!.user_id}
    WHERE c.status = 'published'
    ORDER BY (l.status = 'live') DESC, c.course_type = 'full_path' DESC, c.title`;
  const languages = await sql`SELECT language_code, name, region, description, status FROM languages
                              ORDER BY (status = 'live') DESC, (status = 'beta') DESC, name`;
  res.json({ courses, languages });
}

export async function getCourseMap(req: Request<{ courseId: string }>, res: Response) {
  const uid = req.user!.user_id;
  const [course] = await sql`SELECT c.*, l.name AS language_name, l.status AS language_status,
                               e.status AS enrollment_status, (e.user_id IS NOT NULL) AS enrolled
                             FROM courses c JOIN languages l USING (language_code)
                             LEFT JOIN enrollments e ON e.course_id = c.course_id AND e.user_id = ${uid}
                             WHERE (c.course_id = ${req.params.courseId} OR c.slug = ${req.params.courseId}) AND c.status = 'published'`;
  if (!course) return res.status(404).json({ message: "Course not found" });

  const units = await sql`SELECT unit_id, course_id, title, situation, display_order FROM units WHERE course_id = ${course.course_id} ORDER BY display_order, id`;
  const lessons = await sql`
    SELECT l.lesson_id, l.unit_id, l.title, l.intro_md, l.xp_reward, l.display_order, l.is_boss, l.boss_persona_id,
           l.boss_pass_score, l.boss_min_turns, lp.status AS progress_status, COALESCE(lp.best_score, 0) AS best_score,
           (SELECT count(*)::int FROM exercises e WHERE e.lesson_id = l.lesson_id) AS exercise_count,
           CASE WHEN p.persona_id IS NULL THEN NULL ELSE json_build_object('persona_id', p.persona_id, 'name', p.name,
             'avatar_emoji', p.avatar_emoji, 'scenario', p.scenario) END AS persona
    FROM lessons l JOIN units u ON u.unit_id = l.unit_id
    LEFT JOIN lesson_progress lp ON lp.lesson_id = l.lesson_id AND lp.user_id = ${uid}
    LEFT JOIN personas p ON p.persona_id = l.boss_persona_id
    WHERE u.course_id = ${course.course_id} ORDER BY u.display_order, u.id, l.display_order, l.id`;

  let prevDone = true;
  const withStatus = lessons.map((l) => {
    const status = l.progress_status === "completed" ? "completed" : !course.enrolled || !prevDone ? "locked" : l.progress_status === "started" ? "started" : "available";
    prevDone = prevDone && l.progress_status === "completed";
    return { ...(l as Record<string, unknown>), progress_status: undefined, status } as unknown as Record<string, unknown> & { unit_id: string };
  });
  const path_courses = course.course_type === "full_path"
    ? await sql`SELECT c.course_id, c.title, c.cover_emoji, c.language_code, c.estimated_days, pc.display_order,
                  (SELECT count(*)::int FROM lessons ls JOIN units u ON u.unit_id = ls.unit_id WHERE u.course_id = c.course_id) AS lesson_count,
                  (SELECT count(*)::int FROM lessons ls JOIN units u ON u.unit_id = ls.unit_id
                     JOIN lesson_progress lp ON lp.lesson_id = ls.lesson_id AND lp.user_id = ${uid} AND lp.status = 'completed'
                   WHERE u.course_id = c.course_id) AS completed_count
                FROM path_courses pc JOIN courses c ON c.course_id = pc.course_id
                WHERE pc.path_course_id = ${course.course_id} AND c.status = 'published' ORDER BY pc.display_order`
    : [];
  const [certificate] = await sql`SELECT certificate_id, title, final_score, issued_at FROM certificates WHERE user_id = ${uid} AND course_id = ${course.course_id}`;
  res.json({
    course: {
      ...course,
      path_courses,
      certificate: certificate ?? null,
      units: units.map((u) => ({ ...u, lessons: withStatus.filter((l) => l.unit_id === u.unit_id) })),
    },
  });
}

export async function getLesson(req: Request<{ lessonId: string }>, res: Response) {
  const uid = req.user!.user_id;
  const access = await lessonAccess(req.params.lessonId, uid);
  if (!access.exists || access.course_status !== "published") return res.status(404).json({ message: "Lesson not found" });
  if (!access.enrolled) return res.status(403).json({ message: "Enroll in the course first" });
  if (!access.unlocked) return res.status(403).json({ message: "Tapusin muna ang naunang lesson. (Finish the previous lesson first.)" });

  const [lesson] = await sql`
    SELECT l.lesson_id, l.unit_id, l.title, l.intro_md, l.xp_reward, l.is_boss, l.boss_persona_id, l.boss_pass_score, l.boss_min_turns,
           u.title AS unit_title, u.situation, c.course_id, c.title AS course_title, c.language_code,
           CASE WHEN p.persona_id IS NULL THEN NULL ELSE json_build_object('persona_id', p.persona_id, 'name', p.name,
             'avatar_emoji', p.avatar_emoji, 'scenario', p.scenario, 'opening_line', p.opening_line) END AS persona
    FROM lessons l JOIN units u ON u.unit_id = l.unit_id JOIN courses c ON c.course_id = u.course_id
    LEFT JOIN personas p ON p.persona_id = l.boss_persona_id
    WHERE l.lesson_id = ${req.params.lessonId}`;
  const exercises = await sql`SELECT exercise_id, lesson_id, type, prompt, content, ai_graded, display_order
                              FROM exercises WHERE lesson_id = ${req.params.lessonId} ORDER BY display_order, id`;
  res.json({
    lesson: { ...lesson, exercises: exercises.map((e) => ({ ...e, content: publicContent(e.type, e.content) })) },
  });
}

export async function getProfile(req: Request, res: Response) {
  const uid = req.user!.user_id;
  const [user] = await sql.query(`SELECT ${SAFE_USER_COLUMNS} FROM users WHERE user_id = $1`, [uid]);
  const badges = await sql`SELECT b.badge_code, b.name, b.description, b.emoji, ub.awarded_at
                           FROM badges b LEFT JOIN user_badges ub ON ub.badge_code = b.badge_code AND ub.user_id = ${uid}
                           ORDER BY ub.awarded_at NULLS LAST, b.name`;
  const certificates = await sql`SELECT ce.certificate_id, ce.course_id, ce.title, ce.final_score, ce.issued_at,
                                   co.title AS course_title, co.cover_emoji
                                 FROM certificates ce JOIN courses co USING (course_id) WHERE ce.user_id = ${uid} ORDER BY ce.issued_at DESC`;
  const [stats] = await sql`SELECT
      (SELECT count(*)::int FROM lesson_progress WHERE user_id = ${uid} AND status = 'completed') AS lessons_completed,
      (SELECT count(*)::int FROM exercise_attempts WHERE user_id = ${uid}) AS attempts,
      (SELECT COALESCE(round(avg(tunog_tao_score))::int, 0) FROM exercise_attempts WHERE user_id = ${uid} AND tunog_tao_score IS NOT NULL) AS avg_tunog_tao,
      (SELECT count(*)::int FROM dataset_entries WHERE created_by = ${uid} AND source = 'learner_suggestion') AS suggestions`;
  // streak is shown as broken if the last active day is before yesterday (Asia/Manila)
  const [alive] = await sql`SELECT (${user.last_active_date}::date >= (now() AT TIME ZONE 'Asia/Manila')::date - 1) AS ok`;
  res.json({
    user: { ...user, streak_days: alive?.ok ? user.streak_days : 0 },
    level: levelForXp(user.xp),
    badges: badges.map((b) => ({ ...b, earned: !!b.awarded_at })),
    certificates,
    stats,
  });
}

export async function getMyEnrollments(req: Request, res: Response) {
  const enrollments = await sql`
    SELECT e.course_id, e.status, e.started_at, c.title, c.cover_emoji, c.language_code, c.course_type,
      (SELECT count(*)::int FROM lessons ls JOIN units u ON u.unit_id = ls.unit_id WHERE u.course_id = c.course_id) AS lesson_count,
      (SELECT count(*)::int FROM lessons ls JOIN units u ON u.unit_id = ls.unit_id
         JOIN lesson_progress lp ON lp.lesson_id = ls.lesson_id AND lp.user_id = e.user_id AND lp.status = 'completed'
       WHERE u.course_id = c.course_id) AS completed_count,
      (SELECT ls.lesson_id FROM lessons ls JOIN units u ON u.unit_id = ls.unit_id
         LEFT JOIN lesson_progress lp ON lp.lesson_id = ls.lesson_id AND lp.user_id = e.user_id
       WHERE u.course_id = c.course_id AND COALESCE(lp.status, '') <> 'completed'
       ORDER BY u.display_order, u.id, ls.display_order, ls.id LIMIT 1) AS next_lesson_id
    FROM enrollments e JOIN courses c ON c.course_id = e.course_id
    WHERE e.user_id = ${req.user!.user_id} AND e.status <> 'dropped' AND c.status = 'published'
    ORDER BY e.status = 'completed', e.updated_at DESC`;
  res.json({ enrollments });
}
