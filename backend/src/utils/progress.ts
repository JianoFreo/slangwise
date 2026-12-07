import { sql } from "../config/db.js";

const MANILA_TODAY = `(now() AT TIME ZONE 'Asia/Manila')::date`;

/**
 * The streak as the learner should see it. streak_days is only written when a lesson is passed, so a
 * stored value goes stale once a day is missed: it is alive only if the last active day is today or
 * yesterday (Asia/Manila), otherwise it is 0. Use this in every SELECT that returns streak_days.
 */
export const EFFECTIVE_STREAK_SQL = `(CASE WHEN last_active_date >= ${MANILA_TODAY} - 1 THEN streak_days ELSE 0 END)`;

/**
 * Adds XP and, when `countsForStreak`, bumps the "Tuloy-tuloy" streak once per Asia/Manila day.
 * A failed attempt neither extends nor resets the streak; it returns the effective (possibly lapsed) value.
 */
export async function addXpAndStreak(user_id: string, xp: number, countsForStreak = true) {
  const nextStreak = `CASE
             WHEN last_active_date = ${MANILA_TODAY} THEN streak_days
             WHEN last_active_date = ${MANILA_TODAY} - 1 THEN streak_days + 1
             ELSE 1 END`;
  const [u] = countsForStreak
    ? await sql.query(
        `WITH prev AS (SELECT last_active_date AS d FROM users WHERE user_id = $1 FOR UPDATE)
         UPDATE users SET
           xp = xp + $2,
           streak_days = ${nextStreak},
           longest_streak = GREATEST(longest_streak, ${nextStreak}),
           last_active_date = ${MANILA_TODAY}
         FROM prev WHERE user_id = $1
         RETURNING xp, streak_days, (prev.d IS DISTINCT FROM ${MANILA_TODAY}) AS streak_extended`,
        [user_id, xp],
      )
    : await sql.query(
        `UPDATE users SET xp = xp + $2 WHERE user_id = $1 RETURNING xp, ${EFFECTIVE_STREAK_SQL} AS streak_days, false AS streak_extended`,
        [user_id, xp],
      );
  // streak_extended: this call added today to the streak (the first passed lesson of the Manila day)
  return u as { xp: number; streak_days: number; streak_extended: boolean };
}

export interface StreakSummary {
  current: number;
  longest: number;
  /** A lesson was passed today (Asia/Manila), so today already counts. */
  today_done: boolean;
  /** The streak is alive but today isn't done yet: it ends at midnight Manila time. */
  at_risk: boolean;
  /** The last 7 Manila days, oldest first; active = the day is part of the current streak. */
  week: { date: string; active: boolean }[];
}

/**
 * The learner's streak for display. The days of the current streak are exactly the `current` days
 * ending at last_active_date, so the week strip needs no extra activity table.
 */
export async function streakSummary(user_id: string): Promise<StreakSummary> {
  const [r] = await sql.query(
    `SELECT ${EFFECTIVE_STREAK_SQL} AS current, GREATEST(longest_streak, streak_days) AS longest,
       COALESCE(last_active_date = ${MANILA_TODAY}, false) AS today_done,
       (SELECT json_agg(json_build_object(
          'date', d::date::text,
          'active', ${EFFECTIVE_STREAK_SQL} > 0 AND d::date BETWEEN last_active_date - (streak_days - 1) AND last_active_date)
          ORDER BY d)
        FROM generate_series(${MANILA_TODAY} - 6, ${MANILA_TODAY}, interval '1 day') d) AS week
     FROM users WHERE user_id = $1`,
    [user_id],
  );
  return { ...r, at_risk: r.current > 0 && !r.today_done } as StreakSummary;
}

export async function awardBadges(user_id: string, codes: string[]) {
  if (!codes.length) return [];
  return sql.query(
    `WITH ins AS (
       INSERT INTO user_badges (user_id, badge_code) SELECT $1, unnest($2::text[])
       ON CONFLICT (user_id, badge_code) DO NOTHING RETURNING badge_code, awarded_at)
     SELECT b.badge_code, b.name, b.description, b.emoji, ins.awarded_at FROM ins JOIN badges b USING (badge_code)`,
    [user_id, codes],
  );
}

/** Ordered lessons of a course with this user's progress. */
export async function courseLessonsWithProgress(course_id: string, user_id: string) {
  return sql.query(
    `SELECT l.lesson_id, l.unit_id, l.title, l.is_boss, l.xp_reward, lp.status AS progress_status, lp.best_score
     FROM lessons l JOIN units u ON u.unit_id = l.unit_id
     LEFT JOIN lesson_progress lp ON lp.lesson_id = l.lesson_id AND lp.user_id = $2
     WHERE u.course_id = $1 ORDER BY u.display_order, u.id, l.display_order, l.id`,
    [course_id, user_id],
  ) as unknown as Promise<{ lesson_id: string; unit_id: string; title: string; is_boss: boolean; xp_reward: number; progress_status: string | null; best_score: number | null }[]>;
}

/** A lesson is unlocked when every lesson before it in the course is completed. */
export async function lessonAccess(lesson_id: string, user_id: string) {
  const [row] = await sql`SELECT u.course_id, c.status AS course_status FROM lessons l JOIN units u ON u.unit_id = l.unit_id
                          JOIN courses c ON c.course_id = u.course_id WHERE l.lesson_id = ${lesson_id}`;
  if (!row) return { exists: false as const };
  const lessons = await courseLessonsWithProgress(row.course_id, user_id);
  const idx = lessons.findIndex((l) => l.lesson_id === lesson_id);
  const unlocked = lessons.slice(0, idx).every((l) => l.progress_status === "completed");
  const [enr] = await sql`SELECT status FROM enrollments WHERE user_id = ${user_id} AND course_id = ${row.course_id}`;
  return { exists: true as const, course_id: row.course_id as string, course_status: row.course_status as string, unlocked, enrolled: !!enr, lessons, idx };
}

/**
 * Records a lesson result. On pass: marks completed, adds XP (first completion gets full XP, replays 20%),
 * updates streak, awards badges, and issues the course certificate when every lesson is done.
 */
export async function completeLesson(user_id: string, lesson_id: string, score: number, passed: boolean) {
  const [lesson] = await sql`SELECT l.xp_reward, l.is_boss, u.course_id FROM lessons l JOIN units u ON u.unit_id = l.unit_id WHERE l.lesson_id = ${lesson_id}`;
  const [prev] = await sql`SELECT status FROM lesson_progress WHERE user_id = ${user_id} AND lesson_id = ${lesson_id}`;
  const firstCompletion = passed && prev?.status !== "completed";

  await sql`INSERT INTO lesson_progress (user_id, lesson_id, status, best_score, attempts, completed_at)
            VALUES (${user_id}, ${lesson_id}, ${passed ? "completed" : "started"}, ${score}, 1, ${passed ? new Date().toISOString() : null})
            ON CONFLICT (user_id, lesson_id) DO UPDATE SET
              status = CASE WHEN lesson_progress.status = 'completed' OR EXCLUDED.status = 'completed' THEN 'completed' ELSE 'started' END,
              best_score = GREATEST(lesson_progress.best_score, EXCLUDED.best_score),
              attempts = lesson_progress.attempts + 1,
              completed_at = COALESCE(lesson_progress.completed_at, EXCLUDED.completed_at)`;

  const xp_earned = passed ? (firstCompletion ? lesson.xp_reward : Math.max(1, Math.round(lesson.xp_reward * 0.2))) : 0;
  const { xp, streak_days, streak_extended } = await addXpAndStreak(user_id, xp_earned, passed);

  const badgeCodes: string[] = [];
  if (passed) badgeCodes.push("first_lesson");
  if (passed && lesson.is_boss) badgeCodes.push("boss_slayer");
  if (passed && streak_days >= 3) badgeCodes.push("streak_3");
  if (passed && streak_days >= 7) badgeCodes.push("streak_7");

  let certificate = null;
  let course_completed = false;
  if (passed) {
    const lessons = await courseLessonsWithProgress(lesson.course_id, user_id);
    course_completed = lessons.length > 0 && lessons.every((l) => l.progress_status === "completed");
    if (course_completed) {
      const avg = Math.round(lessons.reduce((s, l) => s + (l.best_score ?? 0), 0) / lessons.length);
      const [cert] = await sql`
        WITH c AS (SELECT course_id, COALESCE(certificate_title, 'Certified: ' || title) AS t FROM courses WHERE course_id = ${lesson.course_id}),
        ins AS (
          INSERT INTO certificates (user_id, course_id, title, final_score)
          SELECT ${user_id}, course_id, t, ${avg} FROM c
          ON CONFLICT (user_id, course_id) DO UPDATE SET final_score = GREATEST(certificates.final_score, EXCLUDED.final_score)
          RETURNING certificate_id, course_id, title, final_score, issued_at),
        enr AS (
          UPDATE enrollments SET status = 'completed', completed_at = COALESCE(completed_at, now())
          WHERE user_id = ${user_id} AND course_id = ${lesson.course_id} RETURNING 1)
        SELECT ins.*, (SELECT count(*) FROM enr) AS _ FROM ins`;
      certificate = cert;
      badgeCodes.push("course_complete");
    }
  }
  const new_badges = await awardBadges(user_id, badgeCodes);
  return { score, passed, xp_earned, total_xp: xp, streak_days, streak_extended, new_badges, course_completed, certificate };
}
