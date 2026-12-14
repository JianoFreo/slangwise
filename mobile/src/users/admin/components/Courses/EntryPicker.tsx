import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { X } from "lucide-react-native";
import type { DatasetEntry } from "@/interface";
import { api } from "@/lib/axios";
import { Input, Row, T } from "@/components/ui";
import { color, radius } from "@/theme/tokens";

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
    if (q.trim().length < 2) return;
    const t = setTimeout(() => {
      api.get<{ entries: DatasetEntry[] }>("/api/contributor/entries", { params: { language_code: languageCode, status: "approved", search: q, limit: 8 } })
        .then((r) => setResults(r.data.entries)).catch(() => setResults([]));
    }, 250);
    return () => clearTimeout(t);
  }, [q, languageCode]);

  const shown = q.trim().length < 2 ? [] : results;
  return (
    <View style={{ gap: 8 }}>
      <Row wrap gap={6}>
        {value.map((id) => (
          <Pressable key={id} accessibilityRole="button" accessibilityLabel={`Unlink ${known[id]?.text ?? id}`} onPress={() => onChange(value.filter((x) => x !== id))}
            style={{ flexDirection: "row", alignItems: "center", gap: 4, borderRadius: radius.full, backgroundColor: color.brand50, paddingVertical: 4, paddingLeft: 10, paddingRight: 6 }}>
            <T variant="xs" weight="semibold" tone={color.brand700}>{known[id]?.text ?? id}</T>
            <X size={14} color={color.brand700} />
          </Pressable>
        ))}
        {!value.length && <T variant="xs" tone={color.stone400}>None linked yet.</T>}
      </Row>
      <Input placeholder="Search approved entries to link..." value={q} onChangeText={setQ} autoCorrect={false} />
      {shown.length > 0 && (
        <View style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: color.stone200, backgroundColor: color.white, overflow: "hidden" }}>
          {shown.map((e, i) => {
            const linked = value.includes(e.entry_id);
            return (
              <Pressable key={e.entry_id} disabled={linked} onPress={() => { onChange([...value, e.entry_id]); setKnown((k) => ({ ...k, [e.entry_id]: e })); setQ(""); }}
                style={({ pressed }) => [{ padding: 12, minHeight: 44 }, i > 0 && { borderTopWidth: 1, borderTopColor: color.stone100 }, pressed && { backgroundColor: color.stone50 }, linked && { opacity: 0.4 }]}>
                <T variant="small" tone={color.stone500}><T variant="small" weight="semibold" tone={color.ink}>{e.text}</T> · {e.meaning_en}</T>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}
