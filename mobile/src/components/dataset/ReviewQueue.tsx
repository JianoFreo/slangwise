import { useState } from "react";
import { View } from "react-native";
import type { DatasetEntry, Language } from "@/interface";
import { api, errMsg } from "@/lib/axios";
import { useSession } from "@/lib/session";
import { useApi } from "@/lib/useApi";
import { color, radius } from "@/theme/tokens";
import Mascot from "../Mascot";
import { Button, Card, Empty, ErrorNote, Input, Loading, Pill, Row, Sheet, T, Tabs, type Tone } from "../ui";
import EntryForm from "./EntryForm";
import { toDraft } from "./EntryList";

type Decision = "approve" | "reject" | "stale";
const SOURCE_LABEL: Record<string, string> = {
  learner_suggestion: "Learner suggestion", ai_draft: "AI draft", import: "Import", contributor: "Contributor", admin: "Admin",
};

function ReviewCard({ e, languages, isAdmin, onDone }: { e: DatasetEntry & { created_by_name?: string | null }; languages: Language[]; isAdmin: boolean; onDone: (id: string) => void }) {
  const { user } = useSession();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<Decision | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const own = !isAdmin && e.created_by === user?.user_id;
  const tone: Tone = e.source === "learner_suggestion" ? "amber" : e.source === "ai_draft" ? "brand" : "stone";

  async function decide(decision: Decision) {
    setBusy(decision); setError(null);
    try { await api.post(`/api/contributor/entries/${e.entry_id}/review`, { decision, ...(note.trim() ? { note: note.trim() } : {}) }); onDone(e.entry_id); }
    catch (err) { setError(errMsg(err)); } finally { setBusy(null); }
  }
  return (
    <Card style={{ gap: 10 }}>
      <Row wrap gap={6}>
        <Pill tone={tone}>{SOURCE_LABEL[e.source] ?? e.source}</Pill>
        <T variant="xs" style={{ fontFamily: "monospace" }}>{e.language_code}</T>
        <T variant="xs">by {e.created_by_name ?? "unknown"} · {new Date(e.created_at).toLocaleDateString()}</T>
      </Row>
      <T variant="h3">{e.text}</T>
      <View style={{ gap: 2 }}>
        {!!e.meaning_en && <T variant="small" tone={color.stone700}><T variant="small" weight="semibold" tone={color.stone700}>Means: </T>{e.meaning_en}</T>}
        {!!e.standard_form && <T variant="small" tone={color.stone700}><T variant="small" weight="semibold" tone={color.stone700}>Standard: </T>{e.standard_form}</T>}
        <T variant="small" tone={color.stone700}><T variant="small" weight="semibold" tone={color.stone700}>Style: </T>{e.register} · {e.spelling_style} · {e.category.replace(/_/g, " ")}</T>
        {e.slang_status !== "na" && <T variant="small" tone={color.stone700}><T variant="small" weight="semibold" tone={color.stone700}>Slang: </T>{e.slang_status}</T>}
      </View>
      {!!e.context && <View style={{ borderRadius: radius.md, backgroundColor: color.stone50, padding: 10 }}><T variant="small">{e.context}</T></View>}
      {!!e.review_note && <View style={{ borderRadius: radius.md, backgroundColor: color.amber50, padding: 10 }}><T variant="small" tone={color.ink}><T variant="small" weight="semibold" tone={color.ink}>Note: </T>{e.review_note}</T></View>}
      <Input accessibilityLabel="Review note" placeholder="Note for the record (optional)" value={note} onChangeText={setNote} maxLength={500} />
      <ErrorNote message={error} />
      <Row wrap>
        <Button size="sm" variant="success" loading={busy === "approve"} disabled={own} onPress={() => decide("approve")}>Approve</Button>
        <Button size="sm" variant="danger" loading={busy === "reject"} onPress={() => decide("reject")}>Reject</Button>
        <Button size="sm" variant="secondary" loading={busy === "stale"} onPress={() => decide("stale")}>Stale</Button>
        <Button size="sm" variant="ghost" onPress={() => setEditing(true)}>Fix first</Button>
      </Row>
      {own && <T variant="xs">Someone else has to approve your own submission.</T>}
      <Sheet open={editing} onClose={() => setEditing(false)} title="Fix before reviewing">
        <EntryForm entryId={e.entry_id} initial={{ ...toDraft(e), status: "pending_review" }} languages={languages} isAdmin={isAdmin}
          submitLabel="Save (stays in queue)" onSaved={() => setEditing(false)} />
      </Sheet>
    </Card>
  );
}

/** Human review of everything pending: learner suggestions first, then AI drafts, then the rest. */
export default function ReviewQueue({ languages, isAdmin }: { languages: Language[]; isAdmin: boolean }) {
  const { data, error, loading, reload, setData } = useApi<{ entries: DatasetEntry[]; counts: { source: string; n: number }[] }>("/api/contributor/review-queue");
  const [source, setSource] = useState("all");
  if (loading) return <Loading />;
  const entries = (data?.entries ?? []).filter((e) => source === "all" || e.source === source);
  const done = (id: string) => setData((d) => d && { ...d, entries: d.entries.filter((x) => x.entry_id !== id) });
  const tabs = [{ value: "all", label: `All (${data?.entries.length ?? 0})` }, ...(data?.counts ?? []).map((c) => ({ value: c.source, label: `${SOURCE_LABEL[c.source] ?? c.source} (${c.n})` }))];
  return (
    <View style={{ gap: 12 }}>
      <ErrorNote message={error} onRetry={reload} />
      {tabs.length > 2 && <Tabs scrollable value={source} onChange={setSource} items={tabs} />}
      {entries.length === 0
        ? <Empty title="Queue is empty" icon={<Mascot size={40} mood="happy" />}>Walang pending. Salamat sa pag-review!</Empty>
        : entries.map((e) => <ReviewCard key={e.entry_id} e={e} languages={languages} isAdmin={isAdmin} onDone={done} />)}
    </View>
  );
}
