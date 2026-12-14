import { useState } from "react";
import { View } from "react-native";
import { Plus } from "lucide-react-native";
import type { Language, VotePair } from "@/interface";
import { api, errMsg } from "@/lib/axios";
import { useApi } from "@/lib/useApi";
import BackButton from "@/components/BackButton";
import { Button, Card, Empty, ErrorNote, Field, Input, Loading, PageTitle, Pill, Row, Screen, Select, Sheet, StatusPill, T, Tabs } from "@/components/ui";
import { color } from "@/theme/tokens";

const SOURCES = ["textbook", "ai", "dataset", "learner"].map((s) => ({ value: s, label: s }));

function Bar({ label, value, total, tone }: { label: string; value: number; total: number; tone: string }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <View style={{ gap: 4 }}>
      <Row style={{ justifyContent: "space-between" }}><T variant="small" tone={color.ink} numberOfLines={1} style={{ flex: 1 }}>{label}</T><T variant="small" weight="semibold" tone={color.ink}>{pct}%</T></Row>
      <View style={{ height: 10, borderRadius: 5, backgroundColor: color.stone100, overflow: "hidden" }}><View style={{ height: "100%", width: `${pct}%`, backgroundColor: tone }} /></View>
    </View>
  );
}

function NewPairForm({ languages, onSaved }: { languages: Language[]; onSaved: () => void }) {
  const [v, setV] = useState({ language_code: "tl-taglish", prompt_en: "", option_a: "", option_b: "", source_a: "textbook", source_b: "dataset" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function save() {
    setBusy(true); setError(null);
    try { await api.post("/api/admin/votes", v); onSaved(); } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  }
  return (
    <View style={{ gap: 14 }}>
      <Field label="Language"><Select label="Language" value={v.language_code} onChange={(x) => setV({ ...v, language_code: x })} options={languages.map((l) => ({ value: l.language_code, label: l.name }))} /></Field>
      <Field label="English prompt"><Input value={v.prompt_en} onChangeText={(t) => setV({ ...v, prompt_en: t })} placeholder="I'm full!" /></Field>
      <Field label="Option A"><Input value={v.option_a} onChangeText={(t) => setV({ ...v, option_a: t })} placeholder="Ako ay busog na." /></Field>
      <Field label="Source A"><Select label="Source A" value={v.source_a} onChange={(x) => setV({ ...v, source_a: x })} options={SOURCES} /></Field>
      <Field label="Option B"><Input value={v.option_b} onChangeText={(t) => setV({ ...v, option_b: t })} placeholder="Busog na ko!" /></Field>
      <Field label="Source B"><Select label="Source B" value={v.source_b} onChange={(x) => setV({ ...v, source_b: x })} options={SOURCES} /></Field>
      <ErrorNote message={error} />
      <Button loading={busy} disabled={!v.prompt_en || !v.option_a || !v.option_b} onPress={save}>Create pair</Button>
    </View>
  );
}

export default function VoteResultsPage() {
  const [status, setStatus] = useState<"open" | "closed" | "all">("open");
  const { data, error, loading, reload } = useApi<{ pairs: VotePair[] }>(`/api/admin/votes?status=${status}`, [status]);
  const langs = useApi<{ languages: Language[] }>("/api/admin/languages");
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function act(key: string, fn: () => Promise<unknown>) {
    setBusy(key); setActionError(null);
    try { await fn(); await reload(); } catch (e) { setActionError(errMsg(e)); } finally { setBusy(null); }
  }
  return (
    <Screen>
      <BackButton label="More" />
      <PageTitle title="Tama ba? results" subtitle="Weighted votes: learners count 1, contributors 3. Promote the winner into the dataset."
        actions={<Button size="sm" icon={(p) => <Plus {...p} />} onPress={() => setCreating(true)}>New</Button>} />
      <Tabs value={status} onChange={setStatus} items={[{ value: "open", label: "Open" }, { value: "closed", label: "Closed" }, { value: "all", label: "All" }]} />
      <ErrorNote message={error ?? actionError} onRetry={reload} />
      {loading ? <Loading /> : !data?.pairs.length ? <Empty title="No pairs here" /> : data.pairs.map((p) => {
        const t = p.tally!;
        const winner = (p.naturalness_a ?? 0) >= (p.naturalness_b ?? 0) ? "a" : "b";
        return (
          <Card key={p.pair_id} style={{ gap: 12 }}>
            <Row wrap gap={6}>
              <StatusPill status={p.status} />
              <T variant="xs" style={{ fontFamily: "monospace" }}>{p.pair_id} · {p.language_code}</T>
            </Row>
            <T variant="xs" weight="semibold">{t.voters} voters · weight {t.total_weight}</T>
            <T variant="title">“{p.prompt_en}”</T>
            <View style={{ gap: 8 }}>
              <Bar label={`A (${p.source_a}): ${p.option_a}`} value={t.a} total={t.total_weight} tone={color.brand500} />
              <Bar label={`B (${p.source_b}): ${p.option_b}`} value={t.b} total={t.total_weight} tone={color.emerald500} />
              <Bar label="Both OK" value={t.both_ok} total={t.total_weight} tone={color.amber400} />
              <Bar label="Neither" value={t.neither} total={t.total_weight} tone={color.brand700} />
            </View>
            <T variant="small" tone={color.stone600}>Naturalness: A {p.naturalness_a ?? "-"} · B {p.naturalness_b ?? "-"}</T>
            {p.promoted_entry_id ? <Pill tone="emerald">{`Promoted to ${p.promoted_entry_id}`}</Pill> : (
              <Row wrap>
                {(["a", "b"] as const).map((o) => (
                  <Button key={o} size="sm" variant={o === winner && t.voters ? "success" : "secondary"} disabled={!t.voters} loading={busy === p.pair_id + o}
                    onPress={() => act(p.pair_id + o, () => api.post(`/api/admin/votes/${p.pair_id}/promote`, { option: o }))}>{`Promote ${o.toUpperCase()}`}</Button>
                ))}
                <Button size="sm" variant="ghost" loading={busy === p.pair_id + "s"}
                  onPress={() => act(p.pair_id + "s", () => api.patch(`/api/admin/votes/${p.pair_id}`, { status: p.status === "open" ? "closed" : "open" }))}>
                  {p.status === "open" ? "Close" : "Reopen"}
                </Button>
              </Row>
            )}
          </Card>
        );
      })}
      <Sheet open={creating} onClose={() => setCreating(false)} title="New Tama ba? pair">
        {creating && <NewPairForm languages={langs.data?.languages ?? []} onSaved={() => { setCreating(false); reload(); }} />}
      </Sheet>
    </Screen>
  );
}
