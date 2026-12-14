import { View } from "react-native";
import type { EntryHistory } from "@/interface";
import { useApi } from "@/lib/useApi";
import { color, radius } from "@/theme/tokens";
import { ErrorNote, Loading, Pill, Row, T } from "../ui";

const show = (v: unknown) => (v === null || v === undefined || v === "" ? "∅" : Array.isArray(v) ? v.join(", ") || "∅" : String(v));

/** Audit trail of one entry: who changed what, field by field. */
export default function EntryHistoryList({ entryId }: { entryId: string }) {
  const { data, error, loading } = useApi<{ history: EntryHistory[] }>(`/api/contributor/entries/${entryId}/history`, [entryId]);
  if (loading) return <Loading rows={2} />;
  if (error) return <ErrorNote message={error} />;
  if (!data?.history.length) return <T variant="small">No history yet.</T>;
  return (
    <View style={{ gap: 10 }}>
      {data.history.map((h) => {
        const keys = Array.from(new Set([...Object.keys(h.before ?? {}), ...Object.keys(h.after ?? {})]))
          .filter((k) => JSON.stringify(h.before?.[k as keyof typeof h.before]) !== JSON.stringify(h.after?.[k as keyof typeof h.after]));
        return (
          <View key={h.id} style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: color.stone100, padding: 12, gap: 6 }}>
            <Row wrap gap={6}>
              <Pill tone="brand">{h.action}</Pill>
              <T variant="small" weight="semibold" tone={color.ink}>{h.changed_by_name ?? "system"}</T>
              <T variant="xs">{new Date(h.created_at).toLocaleString()}</T>
            </Row>
            {h.before === null ? <T variant="small">Created</T> : keys.length === 0 ? <T variant="small">No field changes</T> : keys.map((k) => (
              <T key={k} variant="small" tone={color.ink}>
                <T variant="xs" style={{ fontFamily: "monospace" }}>{k} </T>
                <T variant="small" tone={color.brand700} style={{ textDecorationLine: "line-through" }}>{show(h.before?.[k as keyof typeof h.before])}</T>
                {" to "}
                <T variant="small" weight="semibold" tone={color.emerald600}>{show(h.after?.[k as keyof typeof h.after])}</T>
              </T>
            ))}
          </View>
        );
      })}
    </View>
  );
}
