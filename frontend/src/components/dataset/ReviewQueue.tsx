import { useState } from "react";
import { api, errMsg } from "../../lib/axios";
import { useApi } from "../../lib/useApi";
import { currentUser } from "../../lib/session";
import type { DatasetEntry, Language } from "../../interface";
import { Button, Card, Empty, ErrorNote, Input, Loading, Modal, Pill, Tabs } from "../ui";
import Mascot from "../Mascot";
import EntryForm from "./EntryForm";
import { toDraft } from "./EntryTable";

type Decision = "approve" | "reject" | "stale";
const SOURCE_LABEL: Record<string, string> = {
  learner_suggestion: "Learner suggestion", ai_draft: "AI draft", import: "Import", contributor: "Contributor", admin: "Admin",
};

function ReviewCard({ e, languages, isAdmin, onDone }: { e: DatasetEntry & { created_by_name?: string | null }; languages: Language[]; isAdmin: boolean; onDone: (id: string) => void }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<Decision | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const own = !isAdmin && e.created_by === currentUser()?.user_id;

  async function decide(decision: Decision) {
    setBusy(decision); setError(null);
    try { await api.post(`/api/contributor/entries/${e.entry_id}/review`, { decision, ...(note.trim() ? { note: note.trim() } : {}) }); onDone(e.entry_id); }
    catch (err) { setError(errMsg(err)); } finally { setBusy(null); }
  }
  return (
    <Card className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Pill tone={e.source === "learner_suggestion" ? "amber" : e.source === "ai_draft" ? "brand" : "stone"}>{SOURCE_LABEL[e.source] ?? e.source}</Pill>
        <span className="font-mono text-xs text-stone-500">{e.language_code}</span>
        <span className="text-xs text-stone-500">by {e.created_by_name ?? "unknown"} · {new Date(e.created_at).toLocaleDateString()}</span>
      </div>
      <p className="font-display text-xl font-semibold">{e.text}</p>
      <div className="grid gap-1 text-sm text-stone-700 sm:grid-cols-2">
        {e.meaning_en && <p><span className="font-semibold">Means:</span> {e.meaning_en}</p>}
        {e.standard_form && <p><span className="font-semibold">Standard:</span> {e.standard_form}</p>}
        <p><span className="font-semibold">Style:</span> {e.register} · {e.spelling_style} · {e.category.replace(/_/g, " ")}</p>
        {e.slang_status !== "na" && <p><span className="font-semibold">Slang:</span> {e.slang_status}</p>}
      </div>
      {e.context && <p className="rounded-2xl bg-stone-50 p-2 text-sm text-stone-600">{e.context}</p>}
      {e.review_note && <p className="rounded-2xl bg-amber-50 p-2 text-sm"><span className="font-semibold">Note:</span> {e.review_note}</p>}
      <Input aria-label="Review note" placeholder="Note for the record (optional)" value={note} onChange={(ev) => setNote(ev.target.value)} maxLength={500} />
      <ErrorNote message={error} />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="success" loading={busy === "approve"} disabled={own} title={own ? "Someone else has to approve your own submission" : undefined} onClick={() => decide("approve")}>Approve</Button>
        <Button size="sm" variant="danger" loading={busy === "reject"} onClick={() => decide("reject")}>Reject</Button>
        <Button size="sm" variant="secondary" loading={busy === "stale"} onClick={() => decide("stale")}>Stale</Button>
        <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>Fix first</Button>
      </div>
      <Modal open={editing} onClose={() => setEditing(false)} title="Fix before reviewing" wide>
        <EntryForm entryId={e.entry_id} initial={{ ...toDraft(e), status: "pending_review" }} languages={languages} isAdmin={isAdmin}
          submitLabel="Save (stays in queue)" onSaved={() => setEditing(false)} />
      </Modal>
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
    <div className="space-y-3">
      <ErrorNote message={error} onRetry={reload} />
      {tabs.length > 2 && <Tabs value={source} onChange={setSource} items={tabs} />}
      {entries.length === 0 ? (
        <Empty title="Queue is empty"><span className="inline-flex items-center gap-2"><Mascot size={40} mood="happy" /> Walang pending. Salamat sa pag-review!</span></Empty>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">{entries.map((e) => <ReviewCard key={e.entry_id} e={e} languages={languages} isAdmin={isAdmin} onDone={done} />)}</div>
      )}
    </div>
  );
}
