import { useApi } from "../../lib/useApi";
import type { EntryHistory } from "../../interface";
import { ErrorNote, Loading, Pill } from "../ui";

const show = (v: unknown) => (v === null || v === undefined || v === "" ? "∅" : Array.isArray(v) ? v.join(", ") || "∅" : String(v));

/** Audit trail of one entry: who changed what, field by field. */
export default function EntryHistoryList({ entryId }: { entryId: string }) {
  const { data, error, loading } = useApi<{ history: EntryHistory[] }>(`/api/contributor/entries/${entryId}/history`, [entryId]);
  if (loading) return <Loading />;
  if (error) return <ErrorNote message={error} />;
  if (!data?.history.length) return <p className="text-sm text-stone-500">No history yet.</p>;
  return (
    <ol className="space-y-3">
      {data.history.map((h) => {
        const keys = Array.from(new Set([...Object.keys(h.before ?? {}), ...Object.keys(h.after ?? {})]))
          .filter((k) => JSON.stringify(h.before?.[k as keyof typeof h.before]) !== JSON.stringify(h.after?.[k as keyof typeof h.after]));
        return (
          <li key={h.id} className="rounded-2xl border border-stone-100 p-3 text-sm">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <Pill tone="brand">{h.action}</Pill>
              <span className="font-semibold">{h.changed_by_name ?? "system"}</span>
              <span className="text-xs text-stone-500">{new Date(h.created_at).toLocaleString()}</span>
            </div>
            {h.before === null ? <p className="text-stone-500">Created</p> : keys.length === 0 ? <p className="text-stone-500">No field changes</p> : (
              <ul className="space-y-0.5">
                {keys.map((k) => (
                  <li key={k}><span className="font-mono text-xs text-stone-500">{k}</span>{" "}
                    <span className="text-brand-700 line-through">{show(h.before?.[k as keyof typeof h.before])}</span> to <span className="font-semibold text-emerald-600">{show(h.after?.[k as keyof typeof h.after])}</span></li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}
