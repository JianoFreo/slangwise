import { useState } from "react";
import { RefreshControl, View } from "react-native";
import { useApi } from "@/lib/useApi";
import BackButton from "@/components/BackButton";
import { Button, Empty, ErrorNote, Loading, PageTitle, Pill, Row, Screen, Select, T } from "@/components/ui";
import { color, radius } from "@/theme/tokens";

interface Log {
  id: number; user_id: string | null; username: string | null; display_name: string | null; action: string;
  status: "success" | "failure" | "blocked"; target_type: string | null; target_id: string | null; metadata: Record<string, unknown>; created_at: string;
}
const PAGE = 50;
const GROUPS = ["auth", "dataset", "course", "persona", "user", "vote"];

export default function ActivityPage() {
  const [action, setAction] = useState("");
  const [offset, setOffset] = useState(0);
  const params = new URLSearchParams({ limit: String(PAGE), offset: String(offset), ...(action ? { action } : {}) });
  const { data, error, loading, reload, refresh, refreshing } = useApi<{ logs: Log[]; total: number }>(`/api/admin/activity?${params}`);
  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.brand600} />}>
      <BackButton label="More" />
      <PageTitle title="Activity" subtitle="Who did what, newest first. Pull down to refresh." />
      <Select label="Action type" value={action} onChange={(a) => { setAction(a); setOffset(0); }}
        options={[{ value: "", label: "All actions" }, ...GROUPS.map((g) => ({ value: `${g}.`, label: g }))]} />
      <ErrorNote message={error} onRetry={reload} />
      {loading ? <Loading /> : !data?.logs.length ? <Empty title="Nothing logged yet." /> : (
        <View style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: color.stone200, backgroundColor: color.white, overflow: "hidden" }}>
          {data.logs.map((l, i) => (
            <View key={l.id} style={[{ padding: 12, gap: 4 }, i > 0 && { borderTopWidth: 1, borderTopColor: color.stone100 }]}>
              <Row wrap gap={6}>
                <Pill tone={l.status === "success" ? "stone" : "rose"}>{l.action}</Pill>
                <T variant="small" weight="semibold" tone={color.ink}>{l.display_name ?? l.username ?? "system"}</T>
              </Row>
              <T variant="xs">{new Date(l.created_at).toLocaleString()}{l.target_id ? ` · ${l.target_id}` : ""}</T>
              {Object.keys(l.metadata ?? {}).length > 0 && <T variant="xs" tone={color.stone500} numberOfLines={2} style={{ fontFamily: "monospace" }}>{JSON.stringify(l.metadata)}</T>}
            </View>
          ))}
        </View>
      )}
      <Row style={{ justifyContent: "space-between" }}>
        <T variant="small">{data?.total ? `${offset + 1}-${Math.min(offset + PAGE, data.total)} of ${data.total}` : ""}</T>
        <Row>
          <Button size="sm" variant="secondary" disabled={offset === 0} onPress={() => setOffset(Math.max(0, offset - PAGE))}>Prev</Button>
          <Button size="sm" variant="secondary" disabled={!data || offset + PAGE >= data.total} onPress={() => setOffset(offset + PAGE)}>Next</Button>
        </Row>
      </Row>
    </Screen>
  );
}
