import { useState } from "react";
import { useApi } from "../../../lib/useApi";
import { Button, ErrorNote, Loading, PageTitle, Pill, Select } from "../../../components/ui";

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
  const { data, error, loading, reload } = useApi<{ logs: Log[]; total: number }>(`/api/admin/activity?${params}`);
  return (
    <div className="space-y-4">
      <PageTitle title="Activity" subtitle="Who did what, newest first." actions={<Button variant="secondary" onClick={reload}>Refresh</Button>} />
      <Select aria-label="Action type" value={action} onChange={(e) => { setAction(e.target.value); setOffset(0); }} className="max-w-xs">
        <option value="">All actions</option>{GROUPS.map((g) => <option key={g} value={`${g}.`}>{g}</option>)}
      </Select>
      <ErrorNote message={error} onRetry={reload} />
      {loading ? <Loading /> : (
        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
          <table className="w-full min-w-[680px] text-sm">
            <thead className="bg-stone-50 text-left text-xs font-medium text-stone-500"><tr><th className="p-2">When</th><th className="p-2">Who</th><th className="p-2">Action</th><th className="p-2">Target</th><th className="p-2">Details</th></tr></thead>
            <tbody>
              {(data?.logs ?? []).map((l) => (
                <tr key={l.id} className="border-t border-stone-100 align-top">
                  <td className="whitespace-nowrap p-2 text-xs text-stone-500">{new Date(l.created_at).toLocaleString()}</td>
                  <td className="p-2 font-semibold">{l.display_name ?? l.username ?? "system"}</td>
                  <td className="p-2"><Pill tone={l.status === "success" ? "stone" : "jeep"}>{l.action}</Pill></td>
                  <td className="p-2 font-mono text-xs">{l.target_id ?? ""}</td>
                  <td className="max-w-sm truncate p-2 font-mono text-xs text-stone-500" title={JSON.stringify(l.metadata)}>{Object.keys(l.metadata ?? {}).length ? JSON.stringify(l.metadata) : ""}</td>
                </tr>
              ))}
              {!data?.logs.length && <tr><td colSpan={5} className="p-4 text-center text-stone-500">Nothing logged yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex items-center justify-between text-sm">
        <span className="text-stone-500">{data?.total ? `${offset + 1}-${Math.min(offset + PAGE, data.total)} of ${data.total}` : ""}</span>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE))}>Prev</Button>
          <Button size="sm" variant="secondary" disabled={!data || offset + PAGE >= data.total} onClick={() => setOffset(offset + PAGE)}>Next</Button>
        </div>
      </div>
    </div>
  );
}
