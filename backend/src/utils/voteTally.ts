/** Weighted tally SQL fragment for a vote_pairs alias `vp` (learner weight 1, contributor/admin weight 3). */
export const TALLY_SQL = `
  (SELECT json_build_object(
     'a', COALESCE(sum(weight) FILTER (WHERE choice = 'a'), 0)::int,
     'b', COALESCE(sum(weight) FILTER (WHERE choice = 'b'), 0)::int,
     'both_ok', COALESCE(sum(weight) FILTER (WHERE choice = 'both_ok'), 0)::int,
     'neither', COALESCE(sum(weight) FILTER (WHERE choice = 'neither'), 0)::int,
     'total_weight', COALESCE(sum(weight), 0)::int,
     'voters', count(*)::int)
   FROM votes v WHERE v.pair_id = vp.pair_id)`;

export interface Tally { a: number; b: number; both_ok: number; neither: number; total_weight: number; voters: number }

/** 0-100 naturalness of one option: full credit for its own votes, half credit for "both ok". */
export const naturalness = (t: Tally, opt: "a" | "b") =>
  t.total_weight ? Math.round(((t[opt] + t.both_ok * 0.5) / t.total_weight) * 10000) / 100 : null;
