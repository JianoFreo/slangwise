import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { Check } from "lucide-react-native";
import type { DatasetEntry, EntryStatus, Language } from "@/interface";
import { CATEGORIES, ENTRY_SOURCES, ENTRY_STATUSES } from "@/interface";
import { api, errMsg } from "@/lib/axios";
import { color, radius } from "@/theme/tokens";
import { Button, Card, Empty, ErrorNote, Input, Loading, Pill, Row, Select, Sheet, StatusPill, T } from "../ui";
import EntryForm, { type EntryDraft } from "./EntryForm";
import EntryHistoryList from "./EntryHistoryList";

const PAGE = 30;
type Filters = { language_code: string; status: string; category: string; source: string; search: string; created_by_me: string };
const BULK: { action: "approve" | "reject" | "stale"; label: string; variant: "success" | "danger" | "secondary" }[] = [
  { action: "approve", label: "Approve", variant: "success" },
  { action: "reject", label: "Reject", variant: "danger" },
  { action: "stale", label: "Stale", variant: "secondary" },
];
const pretty = (s: string) => s.replace(/_/g, " ");
const anyOf = (label: string, values: readonly string[]) => [{ value: "", label }, ...values.map((v) => ({ value: v, label: pretty(v) }))];

export const toDraft = (e: DatasetEntry): EntryDraft => ({
  language_code: e.language_code, text: e.text, standard_form: e.standard_form, meaning_en: e.meaning_en, register: e.register,
  spelling_style: e.spelling_style, category: e.category, context: e.context, tags: e.tags, slang_status: e.slang_status, status: e.status,
});

/**
 * Filterable dataset list: the phone version of frontend/src/components/dataset/EntryTable.tsx (cards instead of a table).
 * Admins get multi-select bulk actions and a status picker; contributors are scoped by the API to their languages.
 */
export default function EntryList({ languages, isAdmin, mine = false, reloadKey = 0 }: { languages: Language[]; isAdmin: boolean; mine?: boolean; reloadKey?: number }) {
  const [f, setF] = useState<Filters>({ language_code: "", status: "", category: "", source: "", search: "", created_by_me: mine ? "true" : "" });
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const [rows, setRows] = useState<DatasetEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [nonce, setNonce] = useState(0);
  const [doneKey, setDoneKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<DatasetEntry | null>(null);
  const [history, setHistory] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const params: Record<string, string> = { limit: String(PAGE), offset: String(offset) };
  Object.entries(f).forEach(([k, v]) => { if (v) params[k] = v; });
  const queryKey = JSON.stringify([params, reloadKey, nonce]);
  // loading is derived: true until the reply for the current filters arrives
  const loading = doneKey !== queryKey;
  const load = () => setNonce((n) => n + 1);
  useEffect(() => {
    let live = true;
    const p = JSON.parse(queryKey)[0] as Record<string, string>;
    api.get<{ entries: DatasetEntry[]; total: number }>("/api/contributor/entries", { params: p })
      .then(({ data }) => { if (live) { setRows(data.entries); setTotal(data.total); setSelected(new Set()); setError(null); } })
      .catch((e) => { if (live) setError(errMsg(e)); })
      .finally(() => { if (live) setDoneKey(queryKey); });
    return () => { live = false; };
  }, [queryKey]);
  useEffect(() => { const t = setTimeout(() => { setOffset(0); setF((x) => (x.search === search ? x : { ...x, search })); }, 300); return () => clearTimeout(t); }, [search]);

  const setFilter = (k: keyof Filters, v: string) => { setOffset(0); setF({ ...f, [k]: v }); };
  const toggle = (id: string) => { const s = new Set(selected); if (s.has(id)) s.delete(id); else s.add(id); setSelected(s); };
  const active = [f.language_code, f.status, f.category, f.source].filter(Boolean).length;

  async function bulk(action: (typeof BULK)[number]["action"]) {
    setBulkBusy(action); setError(null);
    try { await api.post("/api/admin/entries/bulk", { entry_ids: [...selected], action }); load(); }
    catch (e) { setError(errMsg(e)); } finally { setBulkBusy(null); }
  }
  async function setStatus(e: DatasetEntry, status: EntryStatus) {
    try {
      const { data } = await api.patch<{ entry: DatasetEntry }>(`/api/contributor/entries/${e.entry_id}`, { status });
      setRows((r) => r.map((x) => (x.entry_id === e.entry_id ? data.entry : x)));
    } catch (err) { setError(errMsg(err)); }
  }

  return (
    <View style={{ gap: 12 }}>
      <Row>
        <View style={{ flex: 1 }}><Input accessibilityLabel="Search" placeholder="Search text or meaning..." value={search} onChangeText={setSearch} autoCorrect={false} /></View>
        <Button variant="secondary" onPress={() => setShowFilters(true)}>{active ? `Filters (${active})` : "Filters"}</Button>
      </Row>

      {isAdmin && selected.size > 0 && (
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, borderRadius: radius.lg, backgroundColor: color.ink, padding: 10, paddingLeft: 14 }}>
          <T weight="semibold" tone={color.white}>{selected.size} selected</T>
          {BULK.map((b) => <Button key={b.action} size="sm" variant={b.variant} loading={bulkBusy === b.action} onPress={() => bulk(b.action)}>{b.label}</Button>)}
          <Pressable onPress={() => setSelected(new Set())} hitSlop={8} style={{ marginLeft: "auto" }}><T variant="small" tone={color.stone300}>Clear</T></Pressable>
        </View>
      )}
      <ErrorNote message={error} onRetry={load} />
      {loading ? <Loading /> : rows.length === 0 ? <Empty title="No entries match">Try different filters.</Empty> : rows.map((e) => {
        const on = selected.has(e.entry_id);
        return (
          <Card key={e.entry_id} style={[{ gap: 8, padding: 16 }, on && { borderColor: color.amber400, backgroundColor: color.amber50 }]}>
            <Row style={{ alignItems: "flex-start" }}>
              {isAdmin && (
                <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`Select ${e.text}`} onPress={() => toggle(e.entry_id)} hitSlop={8}
                  style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 1.5, borderColor: on ? color.brand600 : color.stone300, backgroundColor: on ? color.brand600 : color.white, alignItems: "center", justifyContent: "center", marginTop: 2 }}>
                  {on && <Check size={14} color={color.white} strokeWidth={3} />}
                </Pressable>
              )}
              <View style={{ flex: 1, gap: 2 }}>
                <T weight="semibold">{e.text}</T>
                {!!e.standard_form && e.standard_form !== e.text && <T variant="xs">{e.standard_form}</T>}
                {!!e.meaning_en && <T variant="small">{e.meaning_en}</T>}
              </View>
              {!isAdmin && <StatusPill status={e.status} />}
            </Row>
            <Row wrap gap={6}>
              <Pill>{pretty(e.category)}</Pill>
              <Pill>{e.language_code}</Pill>
              <Pill>{`${e.register} · ${pretty(e.spelling_style)}`}</Pill>
              {e.slang_status === "dated" && <Pill tone="rose">dated</Pill>}
              {e.naturalness_score !== null && <Pill tone="emerald">{`${Math.round(Number(e.naturalness_score))}% natural`}</Pill>}
              <Pill>{pretty(e.source)}</Pill>
            </Row>
            {isAdmin && (
              <Select<EntryStatus> label="Status" value={e.status} onChange={(s) => setStatus(e, s)} options={ENTRY_STATUSES.map((s) => ({ value: s, label: pretty(s) }))} />
            )}
            <Row>
              <Button size="sm" variant="ghost" onPress={() => setEditing(e)}>Edit</Button>
              <Button size="sm" variant="ghost" onPress={() => setHistory(e.entry_id)}>History</Button>
            </Row>
          </Card>
        );
      })}
      <Row style={{ justifyContent: "space-between" }}>
        <T variant="small">{total ? `${offset + 1}-${Math.min(offset + PAGE, total)} of ${total}` : ""}</T>
        <Row>
          <Button size="sm" variant="secondary" disabled={offset === 0} onPress={() => setOffset(Math.max(0, offset - PAGE))}>Prev</Button>
          <Button size="sm" variant="secondary" disabled={offset + PAGE >= total} onPress={() => setOffset(offset + PAGE)}>Next</Button>
        </Row>
      </Row>

      <Sheet open={showFilters} onClose={() => setShowFilters(false)} title="Filter entries">
        <Select label="Language" value={f.language_code} onChange={(v) => setFilter("language_code", v)} options={[{ value: "", label: "All languages" }, ...languages.map((l) => ({ value: l.language_code, label: l.name }))]} />
        <Select label="Status" value={f.status} onChange={(v) => setFilter("status", v)} options={anyOf("Any status", ENTRY_STATUSES)} />
        <Select label="Category" value={f.category} onChange={(v) => setFilter("category", v)} options={anyOf("Any category", CATEGORIES)} />
        <Select label="Source" value={f.source} onChange={(v) => setFilter("source", v)} options={anyOf("Any source", ENTRY_SOURCES)} />
        <Button onPress={() => setShowFilters(false)}>Show results</Button>
      </Sheet>
      <Sheet open={!!editing} onClose={() => setEditing(null)} title="Edit entry">
        {editing && <EntryForm key={editing.entry_id} entryId={editing.entry_id} initial={toDraft(editing)} languages={languages} isAdmin={isAdmin}
          onSaved={(saved) => { setRows((r) => r.map((x) => (x.entry_id === saved.entry_id ? saved : x))); setEditing(null); }} />}
      </Sheet>
      <Sheet open={!!history} onClose={() => setHistory(null)} title="Entry history">{history && <EntryHistoryList entryId={history} />}</Sheet>
    </View>
  );
}
