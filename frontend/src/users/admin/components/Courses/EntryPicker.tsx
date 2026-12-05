import { useEffect, useState } from "react";
import { api } from "../../../../lib/axios";
import type { DatasetEntry } from "../../../../interface";
import { Input, Pill } from "../../../../components/ui";

/** Search approved dataset entries and attach them to an exercise. */
export default function EntryPicker({ languageCode, value, onChange }: { languageCode: string; value: string[]; onChange: (ids: string[]) => void }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<DatasetEntry[]>([]);
  const [known, setKnown] = useState<Record<string, DatasetEntry>>({});

  useEffect(() => {
    const missing = value.filter((id) => !known[id]);
    if (!missing.length) return;
    api.get<{ entries: DatasetEntry[] }>("/api/contributor/entries", { params: { ids: missing.join(","), limit: 100 } })
      .then((r) => setKnown((k) => ({ ...k, ...Object.fromEntries(r.data.entries.map((e) => [e.entry_id, e])) })))
      .catch(() => {});
  }, [value, known]);

  useEffect(() => {
    if (q.trim().length < 2) { setResults([]); return; }
    const t = setTimeout(() => {
      api.get<{ entries: DatasetEntry[] }>("/api/contributor/entries", { params: { language_code: languageCode, status: "approved", search: q, limit: 8 } })
        .then((r) => setResults(r.data.entries)).catch(() => setResults([]));
    }, 250);
    return () => clearTimeout(t);
  }, [q, languageCode]);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {value.map((id) => (
          <Pill key={id} tone="brand">
            {known[id]?.text ?? id}
            <button type="button" aria-label={`Unlink ${id}`} className="ml-1 font-semibold" onClick={() => onChange(value.filter((x) => x !== id))}>×</button>
          </Pill>
        ))}
        {!value.length && <span className="text-xs text-stone-400">None linked yet.</span>}
      </div>
      <Input placeholder="Search approved entries to link..." value={q} onChange={(e) => setQ(e.target.value)} />
      {results.length > 0 && (
        <ul className="max-h-48 overflow-y-auto rounded-2xl border border-stone-200 bg-white">
          {results.map((e) => (
            <li key={e.entry_id}>
              <button type="button" disabled={value.includes(e.entry_id)} onClick={() => { onChange([...value, e.entry_id]); setKnown((k) => ({ ...k, [e.entry_id]: e })); setQ(""); }}
                className="w-full px-3 py-2 text-left text-sm hover:bg-stone-50 disabled:opacity-40">
                <span className="font-semibold">{e.text}</span> <span className="text-stone-500">· {e.meaning_en}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
