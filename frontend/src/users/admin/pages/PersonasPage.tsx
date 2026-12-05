import { Avatar } from "../../../components/CourseCover";
import { MessageCircle } from "lucide-react";
import { useState } from "react";
import { api, errMsg } from "../../../lib/axios";
import { useApi } from "../../../lib/useApi";
import type { Language, Persona, Register, SpellingStyle } from "../../../interface";
import { REGISTERS, SPELLING_STYLES } from "../../../interface";
import { Button, Card, ErrorNote, Field, Input, Loading, Modal, PageTitle, Pill, Select, StatusPill, Textarea } from "../../../components/ui";
import ChatWindow from "../../../components/chat/ChatWindow";

type Form = Omit<Persona, "persona_id"> & { system_prompt: string };
const EMPTY: Form = {
  name: "", language_code: "tl-taglish", register: "taglish", spelling_style: "casual_chat", system_prompt: "", scenario: "",
  opening_line: "", avatar_emoji: "🙂", status: "active",
};

function PersonaForm({ initial, languages, onSaved, personaId }: { initial: Form; languages: Language[]; onSaved: () => void; personaId?: string }) {
  const [v, setV] = useState<Form>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof Form>(k: K, val: Form[K]) => setV({ ...v, [k]: val });
  async function save() {
    setBusy(true); setError(null);
    try {
      const body = { ...v, opening_line: v.opening_line || null };
      if (personaId) await api.patch(`/api/admin/personas/${personaId}`, body); else await api.post("/api/admin/personas", body);
      onSaved();
    } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Name"><Input value={v.name} onChange={(e) => set("name", e.target.value)} /></Field>
      <Field label="Avatar emoji"><Input value={v.avatar_emoji} maxLength={16} onChange={(e) => set("avatar_emoji", e.target.value)} /></Field>
      <Field label="Language"><Select value={v.language_code} onChange={(e) => set("language_code", e.target.value)}>{languages.map((l) => <option key={l.language_code} value={l.language_code}>{l.name}</option>)}</Select></Field>
      <Field label="Status"><Select value={v.status} onChange={(e) => set("status", e.target.value as Form["status"])}><option value="active">Active</option><option value="inactive">Inactive</option></Select></Field>
      <Field label="Register"><Select value={v.register} onChange={(e) => set("register", e.target.value as Register)}>{REGISTERS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}</Select></Field>
      <Field label="Spelling style"><Select value={v.spelling_style} onChange={(e) => set("spelling_style", e.target.value as SpellingStyle)}>{SPELLING_STYLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}</Select></Field>
      <div className="sm:col-span-2"><Field label="Scenario (shown to learners)"><Textarea value={v.scenario} onChange={(e) => set("scenario", e.target.value)} /></Field></div>
      <div className="sm:col-span-2"><Field label="Opening line"><Input value={v.opening_line ?? ""} onChange={(e) => set("opening_line", e.target.value)} /></Field></div>
      <div className="sm:col-span-2"><Field label="Character prompt (hidden from learners)" hint="Who they are, how they talk, what they ask about. The base Slangwise prompt and approved dataset examples are added automatically.">
        <Textarea className="min-h-40 font-mono text-sm" value={v.system_prompt} onChange={(e) => set("system_prompt", e.target.value)} /></Field></div>
      <div className="sm:col-span-2"><ErrorNote message={error} /></div>
      <div className="sm:col-span-2"><Button loading={busy} onClick={save}>{personaId ? "Save persona" : "Create persona"}</Button></div>
    </div>
  );
}

export default function PersonasPage() {
  const { data, error, loading, reload } = useApi<{ personas: (Persona & { system_prompt: string })[] }>("/api/admin/personas");
  const langs = useApi<{ languages: Language[] }>("/api/admin/languages");
  const [editing, setEditing] = useState<{ id?: string; form: Form } | null>(null);
  const [sandbox, setSandbox] = useState<string | null>(null);
  const [sbError, setSbError] = useState<string | null>(null);

  async function test(personaId: string) {
    setSbError(null);
    try { const { data: r } = await api.post<{ session_id: string }>(`/api/admin/personas/${personaId}/sandbox`); setSandbox(r.session_id); }
    catch (e) { setSbError(errMsg(e)); }
  }
  if (loading) return <Loading />;
  return (
    <div className="space-y-4">
      <PageTitle title="AI personas" subtitle="Chat partners and boss characters." actions={<Button onClick={() => setEditing({ form: EMPTY })}>+ New persona</Button>} />
      <ErrorNote message={error ?? sbError} onRetry={reload} />
      <div className="grid gap-3 md:grid-cols-2">
        {(data?.personas ?? []).map((p) => (
          <Card key={p.persona_id} className="space-y-2">
            <div className="flex items-center gap-3">
              <Avatar name={p.name} size={44} />
              <div className="flex-1"><p className="font-display text-xl font-semibold">{p.name}</p>
                <div className="flex flex-wrap gap-1"><StatusPill status={p.status} /><Pill tone="brand">{p.language_code}</Pill><Pill>{p.register}</Pill><Pill>{p.spelling_style}</Pill></div></div>
            </div>
            <p className="text-sm text-stone-600">{p.scenario}</p>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => setEditing({ id: p.persona_id, form: { ...p, opening_line: p.opening_line ?? "" } })}>Edit</Button>
              <Button size="sm" variant="ghost" onClick={() => test(p.persona_id)}><MessageCircle aria-hidden />Test chat</Button>
            </div>
          </Card>
        ))}
      </div>
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? "Edit persona" : "New persona"} wide>
        {editing && <PersonaForm key={editing.id ?? "new"} initial={editing.form} personaId={editing.id} languages={langs.data?.languages ?? []} onSaved={() => { setEditing(null); reload(); }} />}
      </Modal>
      <Modal open={!!sandbox} onClose={() => setSandbox(null)} title="Test chat (sandbox, not shown to learners)" wide>
        {sandbox && <ChatWindow sessionId={sandbox} />}
      </Modal>
    </div>
  );
}
