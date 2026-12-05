import { api, errMsg } from "../../../lib/axios";
import { useApi } from "../../../lib/useApi";
import type { Language } from "../../../interface";
import { Card, ErrorNote, Loading, PageTitle, Tabs } from "../../../components/ui";
import { useState } from "react";

export default function LanguagesPage() {
  const { data, error, loading, reload } = useApi<{ languages: (Language & { approved_entries: number })[] }>("/api/admin/languages");
  const [err, setErr] = useState<string | null>(null);
  async function setStatus(code: string, status: Language["status"]) {
    setErr(null);
    try { await api.patch(`/api/admin/languages/${code}`, { status }); reload(); } catch (e) { setErr(errMsg(e)); }
  }
  if (loading) return <Loading />;
  return (
    <div className="space-y-4">
      <PageTitle title="Languages" subtitle="Coming soon languages show in the catalog but can't be enrolled." />
      <ErrorNote message={error ?? err} onRetry={reload} />
      <div className="grid gap-3 md:grid-cols-2">
        {(data?.languages ?? []).map((l) => (
          <Card key={l.language_code} className="space-y-2">
            <div className="flex items-baseline justify-between gap-2"><h2 className="font-display text-xl font-extrabold">{l.name}</h2><code className="text-xs text-stone-500">{l.language_code}</code></div>
            <p className="text-sm text-stone-600">{l.region} · {l.approved_entries} approved entries</p>
            <Tabs value={l.status} onChange={(s) => setStatus(l.language_code, s)} items={[{ value: "live", label: "Live" }, { value: "beta", label: "Beta" }, { value: "coming_soon", label: "Coming soon" }]} />
          </Card>
        ))}
      </div>
    </div>
  );
}
