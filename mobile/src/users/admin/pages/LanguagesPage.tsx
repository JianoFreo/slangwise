import { useState } from "react";
import type { Language } from "@/interface";
import { api, errMsg } from "@/lib/axios";
import { useApi } from "@/lib/useApi";
import BackButton from "@/components/BackButton";
import { Card, ErrorNote, Loading, PageTitle, Row, Screen, T, Tabs } from "@/components/ui";
import { color } from "@/theme/tokens";

export default function LanguagesPage() {
  const { data, error, loading, reload } = useApi<{ languages: (Language & { approved_entries: number })[] }>("/api/admin/languages");
  const [err, setErr] = useState<string | null>(null);
  async function setStatus(code: string, status: Language["status"]) {
    setErr(null);
    try { await api.patch(`/api/admin/languages/${code}`, { status }); reload(); } catch (e) { setErr(errMsg(e)); }
  }
  return (
    <Screen>
      <BackButton label="More" />
      <PageTitle title="Languages" subtitle="Coming soon languages show in the catalog but can't be enrolled." />
      <ErrorNote message={error ?? err} onRetry={reload} />
      {loading ? <Loading /> : (data?.languages ?? []).map((l) => (
        <Card key={l.language_code} style={{ gap: 8 }}>
          <Row style={{ justifyContent: "space-between", alignItems: "baseline" }}>
            <T variant="h3" style={{ flex: 1 }}>{l.name}</T>
            <T variant="xs" style={{ fontFamily: "monospace" }}>{l.language_code}</T>
          </Row>
          <T variant="small" tone={color.stone600}>{l.region} · {l.approved_entries} approved entries</T>
          <Tabs<Language["status"]> value={l.status} onChange={(s) => setStatus(l.language_code, s)}
            items={[{ value: "live", label: "Live" }, { value: "beta", label: "Beta" }, { value: "coming_soon", label: "Coming soon" }]} />
        </Card>
      ))}
    </Screen>
  );
}
