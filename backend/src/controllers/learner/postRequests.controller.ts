import type { Request, Response } from "express";
import { sql } from "../../config/db.js";
import { parseOr400 } from "../../utils/validate.js";
import { lessonAccess, completeLesson, awardBadges } from "../../utils/progress.js";
import { exactMatch, FREE_TEXT_TYPES, type ExerciseContent } from "../../utils/grading.js";
import { aiGradeFreeText } from "../../services/ai/grade.js";
import { logActivity } from "../../utils/activityLogger.js";
import { AttemptSchema, CompleteLessonSchema, SuggestionSchema, type AttemptExercise, type CompleteLesson } from "./dto/learner.dto.js";

export async function enroll(req: Request<{ courseId: string }>, res: Response) {
  const uid = req.user!.user_id;
  const [course] = await sql`SELECT c.course_id, c.course_type, l.status AS language_status FROM courses c JOIN languages l USING (language_code)
                             WHERE c.course_id = ${req.params.courseId} AND c.status = 'published'`;
  if (!course) return res.status(404).json({ message: "Course not found" });
  if (course.language_status === "coming_soon") return res.status(409).json({ message: "Coming soon! Abangan. 🙏" });
  // a full path enrolls you in the path and in every published course inside it, in one statement
  const rows = await sql`
    INSERT INTO enrollments (user_id, course_id)
    SELECT ${uid}, cid FROM (
      SELECT ${course.course_id}::text AS cid
      UNION SELECT pc.course_id FROM path_courses pc JOIN courses c ON c.course_id = pc.course_id
            WHERE pc.path_course_id = ${course.course_id} AND c.status = 'published'
    ) x
    ON CONFLICT (user_id, course_id) DO UPDATE SET status = CASE WHEN enrollments.status = 'dropped' THEN 'active' ELSE enrollments.status END
    RETURNING course_id, status`;
  await logActivity(uid, "course.enroll", { target_type: "course", target_id: course.course_id });
  res.status(201).json({ enrollments: rows });
}

export async function attemptExercise(req: Request<AttemptExercise.params, AttemptExercise.response | AttemptExercise.error, AttemptExercise.body>, res: Response<AttemptExercise.response | AttemptExercise.error>) {
  const b = parseOr400(AttemptSchema, req.body, res);
  if (!b) return;
  const uid = req.user!.user_id;
  const [ex] = await sql`SELECT e.*, c.language_code FROM exercises e JOIN lessons l ON l.lesson_id = e.lesson_id
                         JOIN units u ON u.unit_id = l.unit_id JOIN courses c ON c.course_id = u.course_id
                         WHERE e.exercise_id = ${req.params.exerciseId}`;
  if (!ex) return res.status(404).json({ message: "Exercise not found" });
  const access = await lessonAccess(ex.lesson_id, uid);
  if (!access.exists || access.course_status !== "published" || !access.enrolled || !access.unlocked) {
    return res.status(403).json({ message: "Lesson is locked" });
  }
  const content = ex.content as ExerciseContent;
  let is_correct = false;
  let tunog_tao_score: number | null = null;
  let feedback: string | null = null;
  let graded_by: AttemptExercise.response["graded_by"] = "rule";

  if (!FREE_TEXT_TYPES.has(ex.type)) {
    is_correct = (content.answer ?? "") === b.answer;
  } else if (exactMatch(b.answer, content)) {
    // accepted variants are checked first; AI only runs when nothing matches
    is_correct = true;
    tunog_tao_score = 95;
    graded_by = "exact";
  } else if (ex.ai_graded) {
    const g = await aiGradeFreeText({
      user_id: uid, type: ex.type, prompt: ex.prompt, answer: b.answer,
      reference: content.reference ?? content.accepted?.[0] ?? null, textbook: content.textbook ?? null, language_code: ex.language_code,
    });
    if (g) {
      ({ is_correct, tunog_tao_score, feedback } = g);
      graded_by = "ai";
    } else {
      feedback = "Hindi ma-check ng AI ngayon. Compare your answer with the reference below.";
    }
  }

  const [attempt] = await sql`INSERT INTO exercise_attempts (user_id, exercise_id, answer, is_correct, tunog_tao_score, ai_feedback)
                              VALUES (${uid}, ${ex.exercise_id}, ${JSON.stringify({ text: b.answer })}::jsonb, ${is_correct}, ${tunog_tao_score}, ${feedback})
                              RETURNING attempt_id`;
  if (tunog_tao_score !== null && tunog_tao_score >= 90) await awardBadges(uid, ["tunog_tao"]);
  res.json({
    attempt_id: attempt.attempt_id,
    is_correct, tunog_tao_score, feedback, graded_by,
    explanation: content.explanation ?? null,
    correct_answer: content.answer ?? content.reference ?? content.accepted?.[0] ?? null,
    textbook: content.textbook ?? null,
    totoo: content.totoo ?? content.reference ?? (ex.type === "textbook_vs_totoo" ? content.answer ?? null : null),
  });
}

export async function completeLessonHandler(req: Request<CompleteLesson.params, CompleteLesson.response | CompleteLesson.error, CompleteLesson.body>, res: Response<CompleteLesson.response | CompleteLesson.error>) {
  const b = parseOr400(CompleteLessonSchema, req.body, res);
  if (!b) return;
  const uid = req.user!.user_id;
  const access = await lessonAccess(req.params.lessonId, uid);
  if (!access.exists || access.course_status !== "published") return res.status(404).json({ message: "Lesson not found" });
  if (!access.enrolled || !access.unlocked) return res.status(403).json({ message: "Lesson is locked" });
  const [lesson] = await sql`SELECT is_boss FROM lessons WHERE lesson_id = ${req.params.lessonId}`;
  if (lesson.is_boss) return res.status(400).json({ message: "Boss lessons are completed by winning the chat" });

  // score = share of the lesson's exercises answered correctly, using only this user's submitted attempts
  const [r] = await sql`
    WITH ex AS (SELECT exercise_id FROM exercises WHERE lesson_id = ${req.params.lessonId}),
    att AS (SELECT DISTINCT ON (a.exercise_id) a.exercise_id, a.is_correct FROM exercise_attempts a
            WHERE a.user_id = ${uid} AND a.attempt_id = ANY(${b.attempt_ids}::text[]) AND a.exercise_id IN (SELECT exercise_id FROM ex)
            ORDER BY a.exercise_id, a.is_correct DESC)
    SELECT (SELECT count(*) FROM ex)::int AS total, (SELECT count(*) FROM att)::int AS answered,
           (SELECT count(*) FROM att WHERE is_correct)::int AS correct`;
  if (r.total === 0) return res.status(400).json({ message: "Lesson has no exercises" });
  if (r.answered < r.total) return res.status(400).json({ message: "Answer every exercise first" });
  const score = Math.round((r.correct / r.total) * 100);
  const result = await completeLesson(uid, req.params.lessonId, score, score >= 60);
  res.json(result as CompleteLesson.response);
}

/** "Hindi ganyan magsalita, eto dapat": a learner suggestion goes to the review queue, never straight to approved. */
export async function suggestEntry(req: Request, res: Response) {
  const b = parseOr400(SuggestionSchema, req.body, res);
  if (!b) return;
  const uid = req.user!.user_id;
  const [lang] = await sql`SELECT 1 FROM languages WHERE language_code = ${b.language_code}`;
  if (!lang) return res.status(400).json({ message: "Unknown language" });
  const [entry] = await sql`
    INSERT INTO dataset_entries (language_code, text, meaning_en, category, context, review_note, source, status, created_by, tags)
    VALUES (${b.language_code}, ${b.text}, ${b.meaning_en ?? null}, 'phrase', ${b.context ?? null},
            ${b.original ? `Learner says this is more natural than: "${b.original}"` : null},
            'learner_suggestion', 'pending_review', ${uid}, ARRAY['learner_suggestion'])
    RETURNING entry_id, status`;
  await sql`INSERT INTO dataset_entry_history (entry_id, changed_by, action, after) VALUES (${entry.entry_id}, ${uid}, 'create', ${JSON.stringify(b)}::jsonb)`;
  const new_badges = await awardBadges(uid, ["flywheel"]);
  res.status(201).json({ entry, new_badges });
}
