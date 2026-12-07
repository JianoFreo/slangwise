/**
 * Seeds a showcase learner who has been using Slangwise for about two weeks, so demos and screenshots show
 * a lived-in account: XP, a streak, badges, a finished course with its certificate, courses in progress,
 * chat history with scores, and Tama ba votes.
 *
 *   npm run seed:demo            (login: maria_demo / slangwise-demo)
 *
 * Safe to re-run: it only ever touches this one account, wiping and rebuilding its activity each time.
 */
import bcrypt from "bcryptjs";
import { sql, pool } from "../config/db.js";

const USERNAME = process.env.DEMO_USERNAME ?? "maria_demo";
const PASSWORD = process.env.DEMO_PASSWORD ?? "slangwise-demo";
const DAY = 86_400_000;
const daysAgo = (d: number, hour = 19) =>
  new Date(Date.now() - d * DAY + (hour - 12) * 3_600_000).toISOString();

// ---------- the account ----------
const hash = await bcrypt.hash(PASSWORD, 10);
const [u] = await sql`
  INSERT INTO users (username, email, password_hash, display_name, role, learning_language, learning_goal, onboarded,
                     xp, streak_days, longest_streak, last_active_date, created_at)
  VALUES (${USERNAME}, ${USERNAME + "@slangwise.demo"}, ${hash}, 'Maria Santos', 'learner', 'tl-taglish', 'family', TRUE,
          785, 12, 15, (now() AT TIME ZONE 'Asia/Manila')::date, ${daysAgo(15)})
  ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash, display_name = EXCLUDED.display_name,
    learning_language = EXCLUDED.learning_language, learning_goal = EXCLUDED.learning_goal, onboarded = TRUE,
    xp = EXCLUDED.xp, streak_days = EXCLUDED.streak_days, longest_streak = EXCLUDED.longest_streak, last_active_date = EXCLUDED.last_active_date, account_status = 'active'
  RETURNING user_id`;
const uid: string = u.user_id;

// ---------- wipe this account's previous activity ----------
await sql`DELETE FROM chat_sessions WHERE user_id = ${uid}`; // messages cascade
await sql`DELETE FROM exercise_attempts WHERE user_id = ${uid}`;
await sql`DELETE FROM lesson_progress WHERE user_id = ${uid}`;
await sql`DELETE FROM certificates WHERE user_id = ${uid}`;
await sql`DELETE FROM enrollments WHERE user_id = ${uid}`;
await sql`DELETE FROM user_badges WHERE user_id = ${uid}`;
await sql`DELETE FROM votes WHERE user_id = ${uid}`;

// ---------- courses: [slug, lessons to complete ("all" = whole course incl. boss), days ago started] ----------
const PLAN: [string, number | "all", number][] = [
  ["survive-manila-7-days", "all", 14],
  ["kain-tayo-food-talk", 3, 7],
  ["bisaya-basics-cebu", 2, 4],
  ["jowa-talk", 1, 1],
];

let day = 14;
for (const [slug, take, started] of PLAN) {
  const [course] =
    await sql`SELECT course_id, certificate_title FROM courses WHERE slug = ${slug}`;
  if (!course) {
    console.warn(`skipping ${slug}: course not found`);
    continue;
  }
  const lessons = await sql`
    SELECT l.lesson_id, l.is_boss, l.boss_persona_id, l.boss_pass_score FROM lessons l JOIN units un ON un.unit_id = l.unit_id
    WHERE un.course_id = ${course.course_id} ORDER BY un.display_order, l.display_order`;
  const todo =
    take === "all" ? lessons : lessons.filter((l) => !l.is_boss).slice(0, take);
  const finished = take === "all";
  await sql`INSERT INTO enrollments (user_id, course_id, status, started_at, completed_at)
            VALUES (${uid}, ${course.course_id}, ${finished ? "completed" : "active"}, ${daysAgo(started)}, ${finished ? daysAgo(9) : null})`;
  day = Math.min(day, started);

  for (const [i, l] of todo.entries()) {
    const when = daysAgo(
      Math.max(0, started - Math.floor(i * 0.8)),
      18 + (i % 4),
    );
    if (l.is_boss) {
      // a passed boss chat
      const [s] =
        await sql`INSERT INTO chat_sessions (user_id, persona_id, lesson_id, status, final_score, summary, created_at, updated_at)
        VALUES (${uid}, ${l.boss_persona_id}, ${l.lesson_id}, 'passed', 86,
                'Ang galing! Natural ang "po" mo kay Tita at sakto ang mga sagot mo tungkol sa jowa. Next time, try "Busog pa po ako" para tumanggi sa food nang mas malambing.',
                ${when}, ${when})
        RETURNING session_id`;
      const turns: [string, string, number?, string?][] = [
        [
          "persona",
          "Hay naku anak!! Ikaw na ba yan?? Ang laki mo na ha.. Kumain ka na ba?",
        ],
        [
          "user",
          "Opo Tita, kakakain ko lang po! Kumusta po kayo?",
          88,
          "Kakakain lang po ako, Tita! Kayo po, kumusta?",
        ],
        [
          "persona",
          "Ay mabuti naman.. E ikaw, may jowa ka na ba? Ang ganda mo pa naman!",
        ],
        ["user", "Hala Tita, wala pa po HAHAHA focus muna sa work", 92, ""],
        [
          "persona",
          "Sus, dyan nagsisimula yan! O sige, kumuha ka pa ng pancit ha, marami pa.",
        ],
        [
          "user",
          "Sige po Tita, salamat po! Ang sarap po ng pancit niyo",
          90,
          "",
        ],
        ["persona", "Ay salamat anak! Magbaon ka ha pag-uwi mo."],
        ["user", "Opo, salamat po talaga Tita!", 85, ""],
      ];
      for (const [k, [sender, text, score, better]] of turns.entries()) {
        const fb =
          sender === "user"
            ? {
                tunog_tao_score: score,
                what_sounded_natural:
                  "Warm and respectful, with po in the right places.",
                what_sounded_textbook: "",
                better_version: better,
              }
            : null;
        await sql`INSERT INTO chat_messages (session_id, sender, text, tunog_tao_score, feedback, created_at)
                  VALUES (${s.session_id}, ${sender}, ${text}, ${score ?? null}, ${fb ? JSON.stringify(fb) : null}::jsonb, ${new Date(Date.parse(when) + k * 40_000).toISOString()})`;
      }
    } else {
      const exs =
        await sql`SELECT exercise_id, type, content, ai_graded FROM exercises WHERE lesson_id = ${l.lesson_id} ORDER BY display_order`;
      let correct = 0;
      for (const [k, e] of exs.entries()) {
        const c = e.content as {
          answer?: string;
          reference?: string;
          accepted?: string[];
          options?: string[];
        };
        const miss = (k + i) % 7 === 3; // an occasional wrong answer, like a real learner
        const right = c.answer ?? c.reference ?? c.accepted?.[0] ?? "";
        const wrong = c.options?.find((o) => o !== c.answer) ?? right;
        const isCorrect = !miss || !c.options;
        if (isCorrect) correct++;
        await sql`INSERT INTO exercise_attempts (user_id, exercise_id, answer, is_correct, tunog_tao_score, created_at)
                  VALUES (${uid}, ${e.exercise_id}, ${JSON.stringify({ text: isCorrect ? right : wrong })}::jsonb, ${isCorrect},
                          ${e.ai_graded ? 80 + ((i * 7 + k * 5) % 17) : null}, ${when})`;
      }
      const score = exs.length ? Math.round((correct / exs.length) * 100) : 100;
      await sql`INSERT INTO lesson_progress (user_id, lesson_id, status, best_score, attempts, completed_at, created_at)
                VALUES (${uid}, ${l.lesson_id}, 'completed', ${score}, 1, ${when}, ${when})`;
      continue;
    }
    await sql`INSERT INTO lesson_progress (user_id, lesson_id, status, best_score, attempts, completed_at, created_at)
              VALUES (${uid}, ${l.lesson_id}, 'completed', 86, 1, ${when}, ${when})`;
  }
  if (finished) {
    await sql`INSERT INTO certificates (user_id, course_id, title, final_score, issued_at)
              VALUES (${uid}, ${course.course_id}, ${course.certificate_title ?? "Certified"}, 91, ${daysAgo(9)})`;
  }
}

// ---------- casual chats (not part of a course) ----------
async function chat(
  persona: string,
  status: "open" | "closed",
  ago: number,
  turns: [string, string, number?, string?][],
) {
  const [p] =
    await sql`SELECT persona_id FROM personas WHERE name = ${persona}`;
  if (!p) return;
  const when = daysAgo(ago, 21);
  const [s] =
    await sql`INSERT INTO chat_sessions (user_id, persona_id, status, created_at, updated_at)
                        VALUES (${uid}, ${p.persona_id}, ${status}, ${when}, ${when}) RETURNING session_id`;
  for (const [k, [sender, text, score, better]] of turns.entries()) {
    const fb =
      sender === "user"
        ? {
            tunog_tao_score: score,
            what_sounded_natural:
              score! >= 85
                ? "Sounds like a real GC message."
                : "Understandable and friendly.",
            what_sounded_textbook:
              score! < 85 ? "A bit long for a quick chat." : "",
            better_version: better ?? "",
          }
        : null;
    await sql`INSERT INTO chat_messages (session_id, sender, text, tunog_tao_score, feedback, created_at)
              VALUES (${s.session_id}, ${sender}, ${text}, ${score ?? null}, ${fb ? JSON.stringify(fb) : null}::jsonb, ${new Date(Date.parse(when) + k * 35_000).toISOString()})`;
  }
}
await chat("Barkada Gen Z", "open", 0, [
  ["persona", "guys g ba kayo mamaya?? libre daw ni mark"],
  ["user", "G AKO!! anong oras tayo?", 95],
  ["persona", "mga 7 daw sa bgc, wag ka male-late ha"],
  ["user", "ako pa ba HAHAHA otw na nga ako eh", 93],
  ["persona", "sus otw daw pero nasa bahay pa 😭"],
  [
    "user",
    "uy hindi ah, nasa jeep na ako promise",
    88,
    "uy hindi ah, nasa jeep na ko promise",
  ],
  ["persona", "sige sige, text mo kami pag malapit ka na"],
]);
await chat("Kuya Driver", "closed", 3, [
  ["persona", "Boss, saan tayo? Traffic sa EDSA ha, baka matagalan tayo."],
  ["user", "Kuya, sa Makati po, sa may Ayala lang", 90],
  ["persona", "Sige po, dadaan tayo sa Buendia, mas mabilis dun."],
  ["user", "Sige po Kuya, kayo na po bahala", 94],
]);
await chat("Ate Weng", "closed", 6, [
  ["persona", "Uy, ano sa'yo? Bagong luto yung adobo tsaka sinigang ha."],
  ["user", "Ate, isang sinigang po tsaka dalawang rice", 92],
  ["persona", "Sige, 110 lahat. Dine-in o take out?"],
  ["user", "Dine-in po, salamat Ate!", 95],
]);

// ---------- badges ----------
for (const [code, ago] of [
  ["first_lesson", 14],
  ["streak_3", 11],
  ["tunog_tao", 10],
  ["boss_slayer", 9],
  ["course_complete", 9],
  ["streak_7", 7],
  ["voter", 2],
] as const) {
  await sql`INSERT INTO user_badges (user_id, badge_code, awarded_at) SELECT ${uid}, ${code}, ${daysAgo(ago)}
            WHERE EXISTS (SELECT 1 FROM badges WHERE badge_code = ${code}) ON CONFLICT DO NOTHING`;
}

// ---------- Tama ba votes (on half the open pairs, leaving some to vote on) ----------
const pairs =
  await sql`SELECT pair_id FROM vote_pairs WHERE status = 'open' ORDER BY id`;
for (const [k, p] of pairs
  .slice(0, Math.max(0, Math.floor(pairs.length / 2)))
  .entries()) {
  await sql`INSERT INTO votes (pair_id, user_id, choice, created_at) VALUES (${p.pair_id}, ${uid}, ${k % 5 === 4 ? "both_ok" : "b"}, ${daysAgo(k % 6)}) ON CONFLICT DO NOTHING`;
}

const [st] = await sql`SELECT
  (SELECT count(*)::int FROM lesson_progress WHERE user_id = ${uid}) AS lessons,
  (SELECT count(*)::int FROM exercise_attempts WHERE user_id = ${uid}) AS attempts,
  (SELECT count(*)::int FROM chat_sessions WHERE user_id = ${uid}) AS chats,
  (SELECT count(*)::int FROM user_badges WHERE user_id = ${uid}) AS badges,
  (SELECT count(*)::int FROM votes WHERE user_id = ${uid}) AS votes`;
console.log(
  `Seeded ${USERNAME} (${uid}): ${st.lessons} lessons, ${st.attempts} answers, ${st.chats} chats, ${st.badges} badges, ${st.votes} votes. Password: ${PASSWORD}`,
);
await pool.end();
