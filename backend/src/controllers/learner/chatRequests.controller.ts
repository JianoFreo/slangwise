import type { Request, Response } from "express";
import { sql } from "../../config/db.js";
import { parseOr400 } from "../../utils/validate.js";
import { lessonAccess, completeLesson } from "../../utils/progress.js";
import { loadSession, messagesOf } from "../../utils/chat.js";
import { personaTurn, gradeBoss, type PersonaRow, type Turn } from "../../services/ai/tutor.js";
import { aiErrors } from "./aiRequests.controller.js";
import { StartChatSchema, ChatMessageSchema, type SendChatMessage, type FinishChat } from "./dto/chat.dto.js";

const PUBLIC_PERSONA = `json_build_object('persona_id', p.persona_id, 'name', p.name, 'language_code', p.language_code, 'register', p.register,
  'spelling_style', p.spelling_style, 'scenario', p.scenario, 'opening_line', p.opening_line, 'avatar_emoji', p.avatar_emoji, 'status', p.status)`;

export async function listPersonas(req: Request, res: Response) {
  const personas = await sql`SELECT p.persona_id, p.name, p.language_code, p.register, p.spelling_style, p.scenario, p.opening_line, p.avatar_emoji,
                               l.name AS language_name
                             FROM personas p JOIN languages l USING (language_code)
                             WHERE p.status = 'active' AND l.status <> 'coming_soon'
                             ORDER BY (p.language_code = (SELECT learning_language FROM users WHERE user_id = ${req.user!.user_id})) DESC NULLS LAST, p.name`;
  res.json({ personas });
}

export async function listMySessions(req: Request, res: Response) {
  const sessions = await sql.query(
    `SELECT cs.session_id, cs.status, cs.final_score, cs.lesson_id, cs.created_at, cs.updated_at, ${PUBLIC_PERSONA} AS persona,
       (SELECT count(*)::int FROM chat_messages m WHERE m.session_id = cs.session_id AND m.sender = 'user') AS user_turns
     FROM chat_sessions cs JOIN personas p ON p.persona_id = cs.persona_id
     WHERE cs.user_id = $1 AND NOT cs.is_sandbox ORDER BY cs.updated_at DESC LIMIT 20`,
    [req.user!.user_id],
  );
  res.json({ sessions });
}

export async function startSession(req: Request, res: Response) {
  const b = parseOr400(StartChatSchema, req.body, res);
  if (!b) return;
  const uid = req.user!.user_id;
  let personaId: string;
  let lessonId: string | null = null;
  if (b.lesson_id) {
    const access = await lessonAccess(b.lesson_id, uid);
    if (!access.exists || access.course_status !== "published") return res.status(404).json({ message: "Lesson not found" });
    if (!access.enrolled || !access.unlocked) return res.status(403).json({ message: "Lesson is locked" });
    const [l] = await sql`SELECT is_boss, boss_persona_id FROM lessons WHERE lesson_id = ${b.lesson_id}`;
    if (!l.is_boss || !l.boss_persona_id) return res.status(400).json({ message: "Not a boss lesson" });
    personaId = l.boss_persona_id;
    lessonId = b.lesson_id;
    // resume an open boss session instead of starting over
    const [open] = await sql`SELECT session_id FROM chat_sessions WHERE user_id = ${uid} AND lesson_id = ${lessonId} AND status = 'open' ORDER BY id DESC LIMIT 1`;
    if (open) return res.json({ session_id: open.session_id, resumed: true });
  } else {
    const [p] = await sql`SELECT p.persona_id FROM personas p JOIN languages l USING (language_code)
                          WHERE p.persona_id = ${b.persona_id!} AND p.status = 'active' AND l.status <> 'coming_soon'`;
    if (!p) return res.status(404).json({ message: "Persona not found" });
    personaId = p.persona_id;
  }
  // session + opening line in one statement
  const [s] = await sql`
    WITH s AS (INSERT INTO chat_sessions (user_id, persona_id, lesson_id) VALUES (${uid}, ${personaId}, ${lessonId}) RETURNING session_id, persona_id),
    m AS (INSERT INTO chat_messages (session_id, sender, text)
          SELECT s.session_id, 'persona', p.opening_line FROM s JOIN personas p ON p.persona_id = s.persona_id WHERE p.opening_line IS NOT NULL)
    SELECT session_id FROM s`;
  res.status(201).json({ session_id: s.session_id, resumed: false });
}

export async function getSession(req: Request<{ sessionId: string }>, res: Response) {
  const s = await loadSession(req.params.sessionId, req.user!.user_id);
  if (!s) return res.status(404).json({ message: "Chat not found" });
  const { system_prompt: _hidden, ...persona } = s.persona;
  res.json({ session: { session_id: s.session_id, persona_id: s.persona_id, lesson_id: s.lesson_id, status: s.status, final_score: s.final_score,
    summary: s.summary, is_sandbox: s.is_sandbox, boss: s.boss, persona, messages: await messagesOf(s.session_id) } });
}

export async function sendMessage(req: Request<SendChatMessage.params, SendChatMessage.response | SendChatMessage.error, SendChatMessage.body>, res: Response<SendChatMessage.response | SendChatMessage.error>) {
  const b = parseOr400(ChatMessageSchema, req.body, res);
  if (!b) return;
  const uid = req.user!.user_id;
  const s = await loadSession(req.params.sessionId, uid);
  if (!s) return res.status(404).json({ message: "Chat not found" });
  if (s.status !== "open") return res.status(409).json({ message: "This chat is finished. Start a new one!" });
  const history = (await messagesOf(s.session_id)) as unknown as Turn[];
  if (history.filter((t) => t.sender === "user").length >= 40) return res.status(409).json({ message: "Chat is full. Finish it to get your score." });

  const out = await aiErrors(res, () => personaTurn(uid, s.persona as PersonaRow, history, b.text));
  if (!out) return;
  const feedback = { tunog_tao_score: out.tunog_tao_score, what_sounded_natural: out.what_sounded_natural, what_sounded_textbook: out.what_sounded_textbook, better_version: out.better_version };
  const rows = await sql`
    WITH u AS (INSERT INTO chat_messages (session_id, sender, text, tunog_tao_score, feedback)
               VALUES (${s.session_id}, 'user', ${b.text}, ${out.tunog_tao_score}, ${JSON.stringify(feedback)}::jsonb)
               RETURNING id, sender, text, tunog_tao_score, feedback, created_at),
    p AS (INSERT INTO chat_messages (session_id, sender, text) SELECT ${s.session_id}, 'persona', ${out.reply} FROM u
          RETURNING id, sender, text, created_at),
    t AS (UPDATE chat_sessions SET updated_at = now() WHERE session_id = ${s.session_id} RETURNING 1)
    SELECT (SELECT row_to_json(u.*) FROM u) AS user_message, (SELECT row_to_json(p.*) FROM p) AS persona_message, (SELECT count(*) FROM t) AS _`;
  res.json({
    user_message: rows[0].user_message,
    persona_message: rows[0].persona_message,
    user_turns: history.filter((t) => t.sender === "user").length + 1,
  });
}

export async function finishSession(req: Request<FinishChat.params>, res: Response<FinishChat.response | FinishChat.error>) {
  const uid = req.user!.user_id;
  const s = await loadSession(req.params.sessionId, uid);
  if (!s) return res.status(404).json({ message: "Chat not found" });
  if (s.status !== "open") return res.status(409).json({ message: "Already finished" });
  const turns = (await messagesOf(s.session_id)) as unknown as (Turn & { tunog_tao_score: number | null })[];
  const userTurns = turns.filter((t) => t.sender === "user");
  const minTurns = s.boss?.min_turns ?? 1;
  if (userTurns.length < minTurns) return res.status(400).json({ message: `Reply at least ${minTurns} times first (${userTurns.length} so far).` });

  const passScore = s.boss?.pass_score ?? 70;
  const g = await aiErrors(res, () => gradeBoss(uid, s.persona as PersonaRow, turns, passScore));
  if (!g) return;
  // blend the holistic grade with the per-message scores so one lucky/unlucky judgement can't decide alone
  const msgScores = userTurns.map((t) => t.tunog_tao_score).filter((x): x is number => x !== null);
  const avg = msgScores.length ? msgScores.reduce((a, b) => a + b, 0) / msgScores.length : g.final_score;
  const final_score = Math.round(g.final_score * 0.6 + avg * 0.4);
  const isBoss = !!s.lesson_id && !s.is_sandbox;
  const passed = final_score >= passScore;
  const status = isBoss ? (passed ? "passed" : "failed") : "closed";
  await sql`UPDATE chat_sessions SET status = ${status}, final_score = ${final_score}, summary = ${g.summary} WHERE session_id = ${s.session_id}`;

  let lesson_result = null;
  if (isBoss) {
    const access = await lessonAccess(s.lesson_id, uid);
    if (access.exists && access.enrolled && access.unlocked) lesson_result = await completeLesson(uid, s.lesson_id, final_score, passed);
  }
  res.json({ final_score, passed: isBoss ? passed : final_score >= passScore, summary: g.summary, status, lesson_result });
}
