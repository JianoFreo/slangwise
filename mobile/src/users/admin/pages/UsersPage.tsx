import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import type { Language, Role } from "@/interface";
import { api, errMsg } from "@/lib/axios";
import { confirm } from "@/lib/confirm";
import { useApi } from "@/lib/useApi";
import { useSession } from "@/lib/session";
import { Button, Card, Checkbox, ErrorNote, Input, Loading, PageTitle, Pill, Row, Screen, Select, Sheet, StatusPill, T } from "@/components/ui";
import { color } from "@/theme/tokens";

interface UserRow {
  user_id: string; username: string; email: string; display_name: string | null; role: Role; account_status: "active" | "deactivated";
  contributor_languages: string[]; xp: number; streak_days: number; last_active_date: string | null; created_at: string;
}
const PAGE = 30;
const ROLES: { value: Role; label: string }[] = [{ value: "learner", label: "learner" }, { value: "contributor", label: "contributor" }, { value: "admin", label: "admin" }];

function LanguagesSheet({ user, languages, onClose, onSaved }: { user: UserRow; languages: Language[]; onClose: () => void; onSaved: (u: UserRow) => void }) {
  const [sel, setSel] = useState<string[]>(user.contributor_languages);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function save() {
    setBusy(true); setError(null);
    try { onSaved((await api.patch<{ user: UserRow }>(`/api/admin/users/${user.user_id}`, { contributor_languages: sel })).data.user); }
    catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  }
  return (
    <Sheet open onClose={onClose} title={`Languages ${user.display_name ?? user.username} can review`}>
      {languages.map((l) => (
        <Checkbox key={l.language_code} value={sel.includes(l.language_code)} label={`${l.name}  (${l.language_code})`}
          onChange={(on) => setSel(on ? [...sel, l.language_code] : sel.filter((x) => x !== l.language_code))} />
      ))}
      <ErrorNote message={error} />
      <Button loading={busy} onPress={save}>Save</Button>
    </Sheet>
  );
}

export default function UsersPage() {
  const me = useSession().user?.user_id;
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
    if (body.account_status === "deactivated" && !(await confirm(`Deactivate ${u.username}? They will be signed out.`, "Deactivate"))) return;
    try { replace((await api.patch<{ user: UserRow }>(`/api/admin/users/${u.user_id}`, body)).data.user); }
    catch (e) { setActionError(errMsg(e)); }
  }

  return (
    <Screen>
      <PageTitle title="Users" subtitle="Promote contributors, assign their languages, deactivate accounts." />
      <Input accessibilityLabel="Search users" placeholder="Search username, name, email..." value={search} onChangeText={setSearch} autoCapitalize="none" autoCorrect={false} />
      <Select label="Role" value={role} onChange={(r) => { setRole(r); setOffset(0); }}
        options={[{ value: "", label: "All roles" }, { value: "learner", label: "Learners" }, { value: "contributor", label: "Contributors" }, { value: "admin", label: "Admins" }]} />
      <ErrorNote message={error ?? actionError} />
      {loading ? <Loading /> : (data?.users ?? []).map((u) => (
        <Card key={u.user_id} style={{ gap: 10, padding: 14 }}>
          <Row style={{ alignItems: "flex-start" }}>
            <View style={{ flex: 1 }}>
              <Row gap={6}><T weight="semibold">{u.display_name ?? u.username}</T>{u.user_id === me && <Pill tone="brand">you</Pill>}</Row>
              <T variant="xs">@{u.username} · {u.email}</T>
              <T variant="xs" tone={color.stone400}>{u.xp} XP · {u.streak_days}d streak</T>
            </View>
            <StatusPill status={u.account_status} />
          </Row>
          <Row>
            <View style={{ flex: 1 }}>
              <Select<Role> label="Role" value={u.role} disabled={u.user_id === me} onChange={(r) => patch(u, { role: r })} options={ROLES} />
            </View>
            {u.user_id !== me && (u.account_status === "active"
              ? <Button size="sm" variant="ghost" onPress={() => patch(u, { account_status: "deactivated" })}>Deactivate</Button>
              : <Button size="sm" variant="ghost" onPress={() => patch(u, { account_status: "active" })}>Reactivate</Button>)}
          </Row>
          {u.role === "contributor" && (
            <Pressable accessibilityRole="button" accessibilityLabel="Assign languages" onPress={() => setLangUser(u)} style={{ flexDirection: "row", flexWrap: "wrap", gap: 4, minHeight: 32, alignItems: "center" }}>
              {u.contributor_languages.length ? u.contributor_languages.map((l) => <Pill key={l} tone="brand">{l}</Pill>) : <T variant="small" weight="semibold" tone={color.brand700}>Assign languages</T>}
            </Pressable>
          )}
          {u.role === "admin" && <T variant="xs" tone={color.stone400}>Reviews all languages</T>}
        </Card>
      ))}
      <Row style={{ justifyContent: "space-between" }}>
        <T variant="small">{data?.total ? `${offset + 1}-${Math.min(offset + PAGE, data.total)} of ${data.total}` : ""}</T>
        <Row>
          <Button size="sm" variant="secondary" disabled={offset === 0} onPress={() => setOffset(Math.max(0, offset - PAGE))}>Prev</Button>
          <Button size="sm" variant="secondary" disabled={!data || offset + PAGE >= data.total} onPress={() => setOffset(offset + PAGE)}>Next</Button>
        </Row>
      </Row>
      {langUser && <LanguagesSheet user={langUser} languages={langs.data?.languages ?? []} onClose={() => setLangUser(null)} onSaved={(u) => { replace(u); setLangUser(null); }} />}
    </Screen>
  );
}
