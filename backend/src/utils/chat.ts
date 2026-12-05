import { sql } from "../config/db.js";

/** Loads a session the caller owns, with its persona and boss settings. */
export async function loadSession(session_id: string, user_id: string) {
  const [s] = await sql`
    SELECT cs.*, row_to_json(p.*) AS persona,
      CASE WHEN l.lesson_id IS NULL THEN NULL ELSE json_build_object('pass_score', l.boss_pass_score, 'min_turns', l.boss_min_turns,
        'lesson_title', l.title, 'course_id', u.course_id) END AS boss
    FROM chat_sessions cs JOIN personas p ON p.persona_id = cs.persona_id
    LEFT JOIN lessons l ON l.lesson_id = cs.lesson_id LEFT JOIN units u ON u.unit_id = l.unit_id
    WHERE cs.session_id = ${session_id} AND cs.user_id = ${user_id}`;
  return s ?? null;
}
export const messagesOf = (session_id: string) =>
  sql`SELECT id, sender, text, tunog_tao_score, feedback, created_at FROM chat_messages WHERE session_id = ${session_id} ORDER BY id`;
