import { useEffect, useMemo, useState } from "react";
import { api, errMsg } from "../../lib/axios";
import type { Badge, VotePair, VoteTally } from "../../interface";
import { Button, Card, Empty, ErrorNote, Loading, cx } from "../ui";
import Mascot from "../Mascot";
import { play } from "../../lib/sfx";

type Pair = Pick<VotePair, "pair_id" | "language_code" | "prompt_en" | "option_a" | "option_b"> & { language_name: string };
type Choice = "a" | "b" | "both_ok" | "neither";

/** "Tama ba?" voting: which one sounds natural? Options are shown in random order; the server never says which is the textbook one. */
export default function TamaBa({ weightNote }: { weightNote?: string }) {
  const [pair, setPair] = useState<Pair | null>(null);
  const [myVotes, setMyVotes] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [voted, setVoted] = useState<{ choice: Choice; tally: VoteTally; badges: Badge[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const swap = useMemo(() => Math.random() < 0.5, [pair?.pair_id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function next() {
    setLoading(true); setError(null); setVoted(null);
    try { const { data } = await api.get<{ pair: Pair | null; my_votes: number }>("/api/learner/votes/next"); setPair(data.pair); setMyVotes(data.my_votes); }
    catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
  }
  useEffect(() => { next(); }, []);

  async function vote(choice: Choice) {
    if (!pair) return;
    setBusy(true); setError(null);
    try {
      const { data } = await api.post<{ tally: VoteTally; badges: Badge[] }>(`/api/learner/votes/${pair.pair_id}`, { choice });
      setVoted({ choice, tally: data.tally, badges: data.badges }); setMyVotes((n) => n + 1);
      play(data.badges.length ? "badge" : "vote");
    } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  }

  if (loading) return <Loading />;
  if (!pair) return <Empty title="Naubos mo na!"><span className="inline-flex items-center gap-2"><Mascot size={40} mood="happy" /> You've voted on every pair. Check back later.</span></Empty>;

  const options: { key: "a" | "b"; text: string }[] = swap ? [{ key: "b", text: pair.option_b }, { key: "a", text: pair.option_a }] : [{ key: "a", text: pair.option_a }, { key: "b", text: pair.option_b }];
  const pct = (k: Choice) => (voted && voted.tally.total_weight ? Math.round((voted.tally[k] / voted.tally.total_weight) * 100) : 0);

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase text-stone-500">{pair.language_name} · you've voted {myVotes}×</p>
        <p className="mt-1 text-stone-600">How would a real person say:</p>
        <p className="font-display text-2xl font-semibold">“{pair.prompt_en}”</p>
      </div>
      <div className="grid gap-3">
        {options.map((o) => (
          <button key={o.key} disabled={!!voted || busy} onClick={() => vote(o.key)}
            className={cx("relative overflow-hidden rounded-2xl border bg-white p-4 text-left text-lg font-semibold transition",
              !voted && "border-stone-200 hover:-translate-y-0.5 hover:border-brand-500",
              voted && (voted.choice === o.key ? "border-brand-500" : "border-stone-200"))}>
            {voted && <span className="absolute inset-y-0 left-0 bg-brand-100 transition-all duration-700" style={{ width: `${pct(o.key)}%` }} aria-hidden />}
            <span className="relative flex items-center justify-between gap-2"><span>{o.text}</span>{voted && <span className="text-sm text-brand-700">{pct(o.key)}%</span>}</span>
          </button>
        ))}
      </div>
      {!voted && (
        <div className="flex justify-center gap-2">
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => vote("both_ok")}>Pwede both</Button>
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => vote("neither")}>Parehong hindi</Button>
        </div>
      )}
      <ErrorNote message={error} />
      {voted && (
        <Card className="animate-pop space-y-2 text-center">
          <p className="font-semibold">{voted.tally.voters} {voted.tally.voters === 1 ? "person has" : "people have"} voted. Both OK: {pct("both_ok")}% · Neither: {pct("neither")}%</p>
          {voted.badges.map((b) => <p key={b.badge_code} className="font-semibold text-amber-700">{b.emoji} New badge: {b.name}!</p>)}
          {weightNote && <p className="text-xs text-stone-500">{weightNote}</p>}
          <Button onClick={next}>Next pair</Button>
        </Card>
      )}
    </div>
  );
}
