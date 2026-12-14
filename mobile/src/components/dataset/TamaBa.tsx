import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Award } from "lucide-react-native";
import type { Badge, VotePair, VoteTally } from "@/interface";
import { api, errMsg } from "@/lib/axios";
import { play } from "@/lib/feedback";
import { color, radius } from "@/theme/tokens";
import Mascot from "@/components/Mascot";
import { Button, Card, Empty, ErrorNote, Loading, Row, T } from "@/components/ui";

type Pair = Pick<VotePair, "pair_id" | "language_code" | "prompt_en" | "option_a" | "option_b"> & { language_name: string };
type Choice = "a" | "b" | "both_ok" | "neither";

/** "Tama ba?" voting. Options are shown in random order; the server never says which is the textbook one. */
export default function TamaBa({ weightNote }: { weightNote?: string }) {
  const [pair, setPair] = useState<Pair | null>(null);
  const [myVotes, setMyVotes] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [voted, setVoted] = useState<{ choice: Choice; tally: VoteTally; badges: Badge[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [swap, setSwap] = useState(false);

  const [round, setRound] = useState(0);
  useEffect(() => {
    let live = true;
    api.get<{ pair: Pair | null; my_votes: number }>("/api/learner/votes/next")
      .then(({ data }) => { if (live) { setPair(data.pair); setSwap(Math.random() < 0.5); setMyVotes(data.my_votes); } })
      .catch((e) => { if (live) setError(errMsg(e)); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [round]);
  const next = () => { setLoading(true); setError(null); setVoted(null); setRound((r) => r + 1); };

  async function vote(choice: Choice) {
    if (!pair) return;
    setBusy(true); setError(null);
    try {
      const { data } = await api.post<{ tally: VoteTally; badges: Badge[] }>(`/api/learner/votes/${pair.pair_id}`, { choice });
      setVoted({ choice, tally: data.tally, badges: data.badges }); setMyVotes((n) => n + 1);
      play(data.badges.length ? "badge" : "vote");
    } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  }

  if (loading) return <Loading rows={2} />;
  if (error && !pair) return <ErrorNote message={error} onRetry={next} />;
  if (!pair) return (
    <Empty title="Naubos mo na!" icon={<Mascot size={40} mood="happy" />}>You’ve voted on every pair. Check back later.</Empty>
  );

  const options: { key: "a" | "b"; text: string }[] = swap ? [{ key: "b", text: pair.option_b }, { key: "a", text: pair.option_a }] : [{ key: "a", text: pair.option_a }, { key: "b", text: pair.option_b }];
  const pct = (k: Choice) => (voted && voted.tally.total_weight ? Math.round((voted.tally[k] / voted.tally.total_weight) * 100) : 0);

  return (
    <View style={{ gap: 16 }}>
      <View style={{ alignItems: "center", gap: 4 }}>
        <T variant="xs" weight="semibold" style={{ textTransform: "uppercase" }}>{pair.language_name} · you’ve voted {myVotes}×</T>
        <T tone={color.stone600}>How would a real person say:</T>
        <T variant="h2" center>“{pair.prompt_en}”</T>
      </View>
      <View style={{ gap: 12 }}>
        {options.map((o) => (
          <Pressable key={o.key} accessibilityRole="button" disabled={!!voted || busy} onPress={() => vote(o.key)}
            style={({ pressed }) => [s.option, voted?.choice === o.key && s.optionPicked, pressed && { transform: [{ scale: 0.98 }] }]}>
            {voted && <View style={[s.fill, { width: `${pct(o.key)}%` }]} />}
            <View style={s.optionRow}>
              <T variant="title" style={{ flex: 1 }}>{o.text}</T>
              {voted && <T variant="small" weight="semibold" tone={color.brand700}>{pct(o.key)}%</T>}
            </View>
          </Pressable>
        ))}
      </View>
      {!voted && (
        <Row style={{ justifyContent: "center" }}>
          <Button size="sm" variant="secondary" disabled={busy} onPress={() => vote("both_ok")}>Pwede both</Button>
          <Button size="sm" variant="secondary" disabled={busy} onPress={() => vote("neither")}>Parehong hindi</Button>
        </Row>
      )}
      <ErrorNote message={error} />
      {voted && (
        <Card style={{ gap: 10, alignItems: "center" }}>
          <T weight="semibold" center>{voted.tally.voters} {voted.tally.voters === 1 ? "person has" : "people have"} voted. Both OK: {pct("both_ok")}% · Neither: {pct("neither")}%</T>
          {voted.badges.map((b) => (
            <Row key={b.badge_code}><Award size={18} color={color.amber600} /><T weight="semibold" tone={color.amber700}>New badge: {b.name}!</T></Row>
          ))}
          {weightNote && <T variant="xs">{weightNote}</T>}
          <Button onPress={next}>Next pair</Button>
        </Card>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  option: { minHeight: 64, borderRadius: radius.lg, borderWidth: 1, borderColor: color.stone200, backgroundColor: color.white, overflow: "hidden", justifyContent: "center" },
  optionPicked: { borderColor: color.brand500, borderWidth: 2 },
  optionRow: { flexDirection: "row", alignItems: "center", gap: 8, padding: 16 },
  fill: { position: "absolute", left: 0, top: 0, bottom: 0, backgroundColor: color.brand100 },
});
