import { useState } from "react";
import { api, errMsg } from "../../../lib/axios";
import { useApi } from "../../../lib/useApi";
import type { Language, VotePair } from "../../../interface";
import { Button, Card, Empty, ErrorNote, Field, Input, Loading, Modal, PageTitle, Pill, Select, StatusPill, Tabs } from "../../../components/ui";

const SOURCES = ["textbook", "ai", "dataset", "learner"] as const;

function Bar({ label, value, total, tone }: { label: string; value: number; total: number; tone: string }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className="text-sm">
      <div className="flex justify-between gap-2"><span className="truncate">{label}</span><span className="font-semibold">{pct}%</span></div>
      <div className="h-2.5 overflow-hidden rounded-full bg-stone-100"><div className={`h-full ${tone}`} style={{ width: `${pct}%` }} /></div>
    </div>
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
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Language"><Select value={v.language_code} onChange={(e) => setV({ ...v, language_code: e.target.value })}>{languages.map((l) => <option key={l.language_code} value={l.language_code}>{l.name}</option>)}</Select></Field>
      <Field label="English prompt"><Input value={v.prompt_en} onChange={(e) => setV({ ...v, prompt_en: e.target.value })} placeholder="I'm full!" /></Field>
      <Field label="Option A"><Input value={v.option_a} onChange={(e) => setV({ ...v, option_a: e.target.value })} placeholder="Ako ay busog na." /></Field>
      <Field label="Source A"><Select value={v.source_a} onChange={(e) => setV({ ...v, source_a: e.target.value })}>{SOURCES.map((s) => <option key={s}>{s}</option>)}</Select></Field>
      <Field label="Option B"><Input value={v.option_b} onChange={(e) => setV({ ...v, option_b: e.target.value })} placeholder="Busog na ko!" /></Field>
      <Field label="Source B"><Select value={v.source_b} onChange={(e) => setV({ ...v, source_b: e.target.value })}>{SOURCES.map((s) => <option key={s}>{s}</option>)}</Select></Field>
      <div className="sm:col-span-2"><ErrorNote message={error} /></div>
      <div><Button loading={busy} disabled={!v.prompt_en || !v.option_a || !v.option_b} onClick={save}>Create pair</Button></div>
    </div>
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
    <div className="space-y-4">
      <PageTitle title="Tama ba? results" subtitle="Weighted votes: learners count 1, contributors 3. Promote the winner into the dataset."
        actions={<Button onClick={() => setCreating(true)}>+ New pair</Button>} />
      <Tabs value={status} onChange={setStatus} items={[{ value: "open", label: "Open" }, { value: "closed", label: "Closed" }, { value: "all", label: "All" }]} />
      <ErrorNote message={error ?? actionError} onRetry={reload} />
      {loading ? <Loading /> : !data?.pairs.length ? <Empty title="No pairs here" /> : (
        <div className="grid gap-3 lg:grid-cols-2">
          {data.pairs.map((p) => {
            const t = p.tally!;
            const winner = (p.naturalness_a ?? 0) >= (p.naturalness_b ?? 0) ? "a" : "b";
            return (
              <Card key={p.pair_id} className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill status={p.status} /><span className="font-mono text-xs text-stone-500">{p.pair_id} · {p.language_code}</span>
                  <span className="ml-auto text-xs font-semibold text-stone-500">{t.voters} voters · weight {t.total_weight}</span>
                </div>
                <p className="font-display text-lg font-semibold">“{p.prompt_en}”</p>
                <div className="space-y-2">
                  <Bar label={`A (${p.source_a}): ${p.option_a}`} value={t.a} total={t.total_weight} tone="bg-brand-500" />
                  <Bar label={`B (${p.source_b}): ${p.option_b}`} value={t.b} total={t.total_weight} tone="bg-emerald-500" />
                  <Bar label="Both OK" value={t.both_ok} total={t.total_weight} tone="bg-amber-400" />
                  <Bar label="Neither" value={t.neither} total={t.total_weight} tone="bg-brand-600" />
                </div>
                <p className="text-sm text-stone-600">Naturalness: A {p.naturalness_a ?? "-"} · B {p.naturalness_b ?? "-"}</p>
                {p.promoted_entry_id ? <Pill tone="emerald">Promoted to {p.promoted_entry_id}</Pill> : (
                  <div className="flex flex-wrap gap-2">
                    {(["a", "b"] as const).map((o) => (
                      <Button key={o} size="sm" variant={o === winner && t.voters ? "success" : "secondary"} disabled={!t.voters} loading={busy === p.pair_id + o}
                        onClick={() => act(p.pair_id + o, () => api.post(`/api/admin/votes/${p.pair_id}/promote`, { option: o }))}>Promote {o.toUpperCase()}</Button>
                    ))}
                    <Button size="sm" variant="ghost" loading={busy === p.pair_id + "s"}
                      onClick={() => act(p.pair_id + "s", () => api.patch(`/api/admin/votes/${p.pair_id}`, { status: p.status === "open" ? "closed" : "open" }))}>
                      {p.status === "open" ? "Close" : "Reopen"}
                    </Button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
      <Modal open={creating} onClose={() => setCreating(false)} title="New Tama ba? pair" wide>
        {creating && <NewPairForm languages={langs.data?.languages ?? []} onSaved={() => { setCreating(false); reload(); }} />}
      </Modal>
    </div>
  );
}
