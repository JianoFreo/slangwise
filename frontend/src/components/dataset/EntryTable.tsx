import { useEffect, useState } from "react";
import { api, errMsg } from "../../lib/axios";
import type { DatasetEntry, EntryStatus, Language } from "../../interface";
import { CATEGORIES, ENTRY_SOURCES, ENTRY_STATUSES } from "../../interface";
import { Button, Card, Empty, ErrorNote, Input, Loading, Modal, Pill, Select, StatusPill, cx } from "../ui";
import EntryForm, { type EntryDraft } from "./EntryForm";
import EntryHistoryList from "./EntryHistoryList";

const PAGE = 50;
type Filters = { language_code: string; status: string; category: string; source: string; search: string; created_by_me: string };
const BULK: { action: "approve" | "reject" | "stale" | "pending_review"; label: string; variant: "success" | "danger" | "secondary" }[] = [
  { action: "approve", label: "Approve", variant: "success" },
  { action: "reject", label: "Reject", variant: "danger" },
  { action: "stale", label: "Mark stale", variant: "secondary" },
];

export const toDraft = (e: DatasetEntry): EntryDraft => ({
  language_code: e.language_code, text: e.text, standard_form: e.standard_form, meaning_en: e.meaning_en, register: e.register,
  spelling_style: e.spelling_style, category: e.category, context: e.context, tags: e.tags, slang_status: e.slang_status, status: e.status,
});

/** Filterable dataset table. Admins get bulk actions and inline status; contributors are scoped by the API to their languages. */
export default function EntryTable({ languages, isAdmin, mine = false, reloadKey = 0 }: { languages: Language[]; isAdmin: boolean; mine?: boolean; reloadKey?: number }) {
  const [f, setF] = useState<Filters>({ language_code: "", status: "", category: "", source: "", search: "", created_by_me: mine ? "true" : "" });
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const [rows, setRows] = useState<DatasetEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<DatasetEntry | null>(null);
  const [history, setHistory] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState<string | null>(null);

  async function load() {
    setLoading(true); setError(null);
    const q = new URLSearchParams({ limit: String(PAGE), offset: String(offset) });
    Object.entries(f).forEach(([k, v]) => v && q.set(k, v));
    try {
      const { data } = await api.get<{ entries: DatasetEntry[]; total: number }>(`/api/contributor/entries?${q}`);
      setRows(data.entries); setTotal(data.total); setSelected(new Set());
    } catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [f, offset, reloadKey]);
  // debounce search
  useEffect(() => { const t = setTimeout(() => { setOffset(0); setF((x) => (x.search === search ? x : { ...x, search })); }, 300); return () => clearTimeout(t); }, [search]);

  const setFilter = (k: keyof Filters, v: string) => { setOffset(0); setF({ ...f, [k]: v }); };
  const toggle = (id: string) => { const s = new Set(selected); if (s.has(id)) s.delete(id); else s.add(id); setSelected(s); };

  async function bulk(action: (typeof BULK)[number]["action"]) {
    setBulkBusy(action); setError(null);
    try { await api.post("/api/admin/entries/bulk", { entry_ids: [...selected], action }); await load(); }
    catch (e) { setError(errMsg(e)); } finally { setBulkBusy(null); }
  }
  async function setStatus(e: DatasetEntry, status: EntryStatus) {
    try {
      const { data } = await api.patch<{ entry: DatasetEntry }>(`/api/contributor/entries/${e.entry_id}`, { status });
      setRows((r) => r.map((x) => (x.entry_id === e.entry_id ? data.entry : x)));
    } catch (err) { setError(errMsg(err)); }
  }

  return (
    <div className="space-y-3">
      <Card className="grid gap-2 p-3 sm:grid-cols-3 lg:grid-cols-6">
        <Input aria-label="Search" placeholder="Search text or meaning..." value={search} onChange={(e) => setSearch(e.target.value)} className="sm:col-span-3 lg:col-span-2" />
        <Select aria-label="Language" value={f.language_code} onChange={(e) => setFilter("language_code", e.target.value)}>
          <option value="">All languages</option>{languages.map((l) => <option key={l.language_code} value={l.language_code}>{l.name}</option>)}
        </Select>
        <Select aria-label="Status" value={f.status} onChange={(e) => setFilter("status", e.target.value)}>
          <option value="">Any status</option>{ENTRY_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
        </Select>
        <Select aria-label="Category" value={f.category} onChange={(e) => setFilter("category", e.target.value)}>
          <option value="">Any category</option>{CATEGORIES.map((c) => <option key={c} value={c}>{c.replace(/_/g, " ")}</option>)}
        </Select>
        <Select aria-label="Source" value={f.source} onChange={(e) => setFilter("source", e.target.value)}>
          <option value="">Any source</option>{ENTRY_SOURCES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
        </Select>
      </Card>

      {isAdmin && selected.size > 0 && (
        <div className="sticky top-2 z-10 flex flex-wrap items-center gap-2 rounded-2xl bg-ink p-2 pl-4 text-white shadow-lg">
          <span className="font-semibold">{selected.size} selected</span>
          {BULK.map((b) => <Button key={b.action} size="sm" variant={b.variant} loading={bulkBusy === b.action} onClick={() => bulk(b.action)}>{b.label}</Button>)}
          <button onClick={() => setSelected(new Set())} className="ml-auto px-2 text-sm text-stone-300 hover:text-white">Clear</button>
        </div>
      )}
      <ErrorNote message={error} onRetry={load} />
      {loading ? <Loading /> : rows.length === 0 ? <Empty title="No entries match">Try different filters.</Empty> : (
        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-stone-50 text-left text-xs font-medium text-stone-500">
              <tr>
                {isAdmin && <th className="w-8 p-2"><input type="checkbox" aria-label="Select all" checked={selected.size === rows.length} onChange={(e) => setSelected(e.target.checked ? new Set(rows.map((r) => r.entry_id)) : new Set())} /></th>}
                <th className="p-2">Text</th><th className="p-2">Meaning</th><th className="p-2">Lang</th><th className="p-2">Style</th><th className="p-2">Status</th><th className="p-2" />
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.entry_id} className={cx("border-t border-stone-100 align-top", selected.has(e.entry_id) && "bg-amber-50")}>
                  {isAdmin && <td className="p-2"><input type="checkbox" aria-label={`Select ${e.text}`} checked={selected.has(e.entry_id)} onChange={() => toggle(e.entry_id)} /></td>}
                  <td className="p-2">
                    <p className="font-semibold">{e.text}</p>
                    {e.standard_form && e.standard_form !== e.text && <p className="text-xs text-stone-500">{e.standard_form}</p>}
                    <div className="mt-1 flex flex-wrap gap-1">
                      <Pill>{e.category.replace(/_/g, " ")}</Pill>
                      {e.slang_status === "dated" && <Pill tone="rose">dated</Pill>}
                      {e.naturalness_score !== null && <Pill tone="emerald">{Math.round(Number(e.naturalness_score))}% natural</Pill>}
                    </div>
                  </td>
                  <td className="max-w-xs p-2 text-stone-600">{e.meaning_en}</td>
                  <td className="p-2 font-mono text-xs">{e.language_code}</td>
                  <td className="p-2 text-xs text-stone-600">{e.register}<br />{e.spelling_style}</td>
                  <td className="p-2">
                    {isAdmin ? (
                      <Select aria-label="Status" value={e.status} onChange={(ev) => setStatus(e, ev.target.value as EntryStatus)} className="min-h-9 py-1 text-xs">
                        {ENTRY_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
                      </Select>
                    ) : <StatusPill status={e.status} />}
                    <p className="mt-1 text-[11px] text-stone-400">{e.source.replace(/_/g, " ")}</p>
                  </td>
                  <td className="whitespace-nowrap p-2 text-right">
                    <Button size="sm" variant="ghost" onClick={() => setEditing(e)}>Edit</Button>
                    <Button size="sm" variant="ghost" onClick={() => setHistory(e.entry_id)}>History</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex items-center justify-between text-sm">
        <span className="text-stone-500">{total ? `${offset + 1}-${Math.min(offset + PAGE, total)} of ${total}` : ""}</span>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE))}>Prev</Button>
          <Button size="sm" variant="secondary" disabled={offset + PAGE >= total} onClick={() => setOffset(offset + PAGE)}>Next</Button>
        </div>
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title="Edit entry" wide>
        {editing && <EntryForm key={editing.entry_id} entryId={editing.entry_id} initial={toDraft(editing)} languages={languages} isAdmin={isAdmin}
          onSaved={(saved) => { setRows((r) => r.map((x) => (x.entry_id === saved.entry_id ? saved : x))); setEditing(null); }} />}
      </Modal>
      <Modal open={!!history} onClose={() => setHistory(null)} title="Entry history">{history && <EntryHistoryList entryId={history} />}</Modal>
    </div>
  );
}
