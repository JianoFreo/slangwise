import { useEffect, useState } from "react";
import { api, errMsg } from "../../../lib/axios";
import { useApi } from "../../../lib/useApi";
import { currentUser } from "../../../lib/session";
import type { Language, Role } from "../../../interface";
import { Button, Card, ErrorNote, Input, Loading, Modal, PageTitle, Pill, Select, StatusPill } from "../../../components/ui";

interface UserRow {
  user_id: string; username: string; email: string; display_name: string | null; role: Role; account_status: "active" | "deactivated";
  contributor_languages: string[]; xp: number; streak_days: number; last_active_date: string | null; created_at: string;
}
const PAGE = 30;

function LanguagesModal({ user, languages, onClose, onSaved }: { user: UserRow; languages: Language[]; onClose: () => void; onSaved: (u: UserRow) => void }) {
  const [sel, setSel] = useState<string[]>(user.contributor_languages);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function save() {
    setBusy(true); setError(null);
    try { onSaved((await api.patch<{ user: UserRow }>(`/api/admin/users/${user.user_id}`, { contributor_languages: sel })).data.user); }
    catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  }
  return (
    <Modal open onClose={onClose} title={`Languages ${user.display_name ?? user.username} can review`}>
      <div className="grid gap-2 sm:grid-cols-2">
        {languages.map((l) => (
          <label key={l.language_code} className="flex items-center gap-2 rounded-xl border border-stone-100 p-2 font-semibold">
            <input type="checkbox" className="h-4 w-4" checked={sel.includes(l.language_code)}
              onChange={(e) => setSel(e.target.checked ? [...sel, l.language_code] : sel.filter((x) => x !== l.language_code))} />
            {l.name} <span className="font-mono text-xs text-stone-400">{l.language_code}</span>
          </label>
        ))}
      </div>
      <ErrorNote message={error} />
      <Button className="mt-3" loading={busy} onClick={save}>Save</Button>
    </Modal>
  );
}

export default function UsersPage() {
  const me = currentUser()?.user_id;
  const [role, setRole] = useState("");
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [offset, setOffset] = useState(0);
  useEffect(() => { const t = setTimeout(() => { setQ(search); setOffset(0); }, 300); return () => clearTimeout(t); }, [search]);
  const params = new URLSearchParams({ limit: String(PAGE), offset: String(offset), ...(role ? { role } : {}), ...(q ? { search: q } : {}) });
  const { data, error, loading, setData } = useApi<{ users: UserRow[]; total: number }>(`/api/admin/users?${params}`);
  const langs = useApi<{ languages: Language[] }>("/api/admin/languages");
  const [langUser, setLangUser] = useState<UserRow | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const replace = (u: UserRow) => setData((d) => d && { ...d, users: d.users.map((x) => (x.user_id === u.user_id ? u : x)) });
  async function patch(u: UserRow, body: Partial<UserRow>) {
    setActionError(null);
    if (body.account_status === "deactivated" && !confirm(`Deactivate ${u.username}? They will be signed out.`)) return;
    try { replace((await api.patch<{ user: UserRow }>(`/api/admin/users/${u.user_id}`, body)).data.user); }
    catch (e) { setActionError(errMsg(e)); }
  }

  return (
    <div className="space-y-4">
      <PageTitle title="Users" subtitle="Promote contributors, assign their languages, deactivate accounts." />
      <Card className="grid gap-2 p-3 sm:grid-cols-3">
        <Input aria-label="Search users" placeholder="Search username, name, email..." value={search} onChange={(e) => setSearch(e.target.value)} className="sm:col-span-2" />
        <Select aria-label="Role" value={role} onChange={(e) => { setRole(e.target.value); setOffset(0); }}>
          <option value="">All roles</option><option value="learner">Learners</option><option value="contributor">Contributors</option><option value="admin">Admins</option>
        </Select>
      </Card>
      <ErrorNote message={error ?? actionError} />
      {loading ? <Loading /> : (
        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-stone-50 text-left text-xs font-medium text-stone-500"><tr><th className="p-2">User</th><th className="p-2">Role</th><th className="p-2">Languages</th><th className="p-2">XP</th><th className="p-2">Status</th><th className="p-2" /></tr></thead>
            <tbody>
              {(data?.users ?? []).map((u) => (
                <tr key={u.user_id} className="border-t border-stone-100">
                  <td className="p-2"><p className="font-semibold">{u.display_name ?? u.username} {u.user_id === me && <Pill tone="brand">you</Pill>}</p><p className="text-xs text-stone-500">@{u.username} · {u.email}</p></td>
                  <td className="p-2">
                    <Select aria-label="Role" value={u.role} disabled={u.user_id === me} onChange={(e) => patch(u, { role: e.target.value as Role })} className="min-h-9 py-1 text-xs">
                      <option value="learner">learner</option><option value="contributor">contributor</option><option value="admin">admin</option>
                    </Select>
                  </td>
                  <td className="p-2">
                    {u.role === "contributor" ? (
                      <button onClick={() => setLangUser(u)} className="flex flex-wrap gap-1 text-left">
                        {u.contributor_languages.length ? u.contributor_languages.map((l) => <Pill key={l} tone="brand">{l}</Pill>) : <span className="text-xs font-semibold text-brand-700">Assign languages</span>}
                      </button>
                    ) : <span className="text-xs text-stone-400">{u.role === "admin" ? "all" : "-"}</span>}
                  </td>
                  <td className="p-2">{u.xp}<span className="text-xs text-stone-400"> · {u.streak_days}d streak</span></td>
                  <td className="p-2"><StatusPill status={u.account_status} /></td>
                  <td className="p-2 text-right">
                    {u.user_id !== me && (u.account_status === "active"
                      ? <Button size="sm" variant="ghost" onClick={() => patch(u, { account_status: "deactivated" })}>Deactivate</Button>
                      : <Button size="sm" variant="ghost" onClick={() => patch(u, { account_status: "active" })}>Reactivate</Button>)}
                  </td>
                </tr>
              ))}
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
      {langUser && <LanguagesModal user={langUser} languages={langs.data?.languages ?? []} onClose={() => setLangUser(null)} onSaved={(u) => { replace(u); setLangUser(null); }} />}
    </div>
  );
}
