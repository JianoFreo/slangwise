import type { Request, Response } from "express";
import { sql } from "../../config/db.js";
import { parseOr400 } from "../../utils/validate.js";
import { awardBadges } from "../../utils/progress.js";
import type { Tally } from "../../utils/voteTally.js";
import { TALLY_SQL } from "../../utils/voteTally.js";
import { VoteSchema, type CastVote } from "./dto/vote.dto.js";

/** "Tama ba?": the next open pair this user has not voted on yet (live languages only). */
export async function nextPair(req: Request, res: Response) {
  const lang =
    typeof req.query.language_code === "string"
      ? req.query.language_code
      : null;
  const uid = req.user!.user_id;
  const [pair] = await sql`
    SELECT vp.pair_id, vp.language_code, l.name AS language_name, vp.prompt_en, vp.option_a, vp.option_b
    FROM vote_pairs vp JOIN languages l USING (language_code)
    WHERE vp.status = 'open' AND l.status <> 'coming_soon' AND (${lang}::text IS NULL OR vp.language_code = ${lang})
      AND NOT EXISTS (SELECT 1 FROM votes v WHERE v.pair_id = vp.pair_id AND v.user_id = ${uid})
    -- the language being learned comes first; other languages only once those run out
    ORDER BY (vp.language_code = (SELECT learning_language FROM users WHERE user_id = ${uid})) DESC NULLS LAST, random() LIMIT 1`;
  const [{ n }] =
    await sql`SELECT count(*)::int AS n FROM votes WHERE user_id = ${uid}`;
  // never reveal which option is the textbook one: sources stay server-side
  res.json({ pair: pair ?? null, my_votes: n });
}

export async function castVote(
  req: Request<
    CastVote.params,
    CastVote.response | CastVote.error,
    CastVote.body
  >,
  res: Response<CastVote.response | CastVote.error>,
) {
  const b = parseOr400(VoteSchema, req.body, res);
  if (!b) return;
  const uid = req.user!.user_id;
  const weight = req.user!.role === "learner" ? 1 : 3;
  const [pair] =
    await sql`SELECT pair_id FROM vote_pairs WHERE pair_id = ${req.params.pairId} AND status = 'open'`;
  if (!pair)
    return res.status(404).json({ message: "Pair not found or closed" });
  await sql`INSERT INTO votes (pair_id, user_id, choice, weight) VALUES (${pair.pair_id}, ${uid}, ${b.choice}, ${weight})
            ON CONFLICT (pair_id, user_id) DO UPDATE SET choice = EXCLUDED.choice, weight = EXCLUDED.weight`;
  const [{ tally }] = await sql.query(
    `SELECT ${TALLY_SQL} AS tally FROM vote_pairs vp WHERE vp.pair_id = $1`,
    [pair.pair_id],
  );
  const [{ n }] =
    await sql`SELECT count(*)::int AS n FROM votes WHERE user_id = ${uid}`;
  const badges = n >= 10 ? await awardBadges(uid, ["voter"]) : [];
  res.json({ tally: tally as Tally, weight, badges });
}
