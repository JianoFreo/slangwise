import { useState } from "react";
import { View } from "react-native";
import { MessageCircle, Plus } from "lucide-react-native";
import type { Language, Persona, Register, SpellingStyle } from "@/interface";
import { REGISTERS, SPELLING_STYLES } from "@/interface";
import { api, errMsg } from "@/lib/axios";
import { useApi } from "@/lib/useApi";
import BackButton from "@/components/BackButton";
import { Avatar } from "@/components/CourseCover";
import { Button, Card, ErrorNote, Field, Input, Loading, PageTitle, Pill, Row, Screen, Select, Sheet, StatusPill, T, Textarea } from "@/components/ui";
import { color } from "@/theme/tokens";
import { go } from "../Admin";

type Form = Omit<Persona, "persona_id"> & { system_prompt: string };
const EMPTY: Form = {
  name: "", language_code: "tl-taglish", register: "taglish", spelling_style: "casual_chat", system_prompt: "", scenario: "",
  opening_line: "", avatar_emoji: "\u{1F642}", status: "active",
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
    <View style={{ gap: 14 }}>
      <Field label="Name"><Input value={v.name} onChangeText={(t) => set("name", t)} /></Field>
      <Field label="Language"><Select label="Language" value={v.language_code} onChange={(x) => set("language_code", x)} options={languages.map((l) => ({ value: l.language_code, label: l.name }))} /></Field>
      <Field label="Status"><Select<Form["status"]> label="Status" value={v.status} onChange={(x) => set("status", x)} options={[{ value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }]} /></Field>
      <Field label="Register"><Select<Register> label="Register" value={v.register} onChange={(x) => set("register", x)} options={REGISTERS} /></Field>
      <Field label="Spelling style"><Select<SpellingStyle> label="Spelling style" value={v.spelling_style} onChange={(x) => set("spelling_style", x)} options={SPELLING_STYLES} /></Field>
      <Field label="Scenario (shown to learners)"><Textarea value={v.scenario} onChangeText={(t) => set("scenario", t)} /></Field>
      <Field label="Opening line"><Input value={v.opening_line ?? ""} onChangeText={(t) => set("opening_line", t)} /></Field>
      <Field label="Character prompt (hidden from learners)" hint="Who they are, how they talk, what they ask about. The base Slangwise prompt and approved dataset examples are added automatically.">
        <Textarea value={v.system_prompt} onChangeText={(t) => set("system_prompt", t)} style={{ minHeight: 160, fontFamily: "monospace", fontSize: 13 }} />
      </Field>
      <ErrorNote message={error} />
      <Button loading={busy} onPress={save}>{personaId ? "Save persona" : "Create persona"}</Button>
    </View>
  );
}

export default function PersonasPage() {
  const { data, error, loading, reload } = useApi<{ personas: (Persona & { system_prompt: string })[] }>("/api/admin/personas");
  const langs = useApi<{ languages: Language[] }>("/api/admin/languages");
  const [editing, setEditing] = useState<{ id?: string; form: Form } | null>(null);
  const [sbError, setSbError] = useState<string | null>(null);
  const [starting, setStarting] = useState<string | null>(null);

  async function test(personaId: string) {
    setSbError(null); setStarting(personaId);
    try { const { data: r } = await api.post<{ session_id: string }>(`/api/admin/personas/${personaId}/sandbox`); go("sandbox", { id: r.session_id }); }
    catch (e) { setSbError(errMsg(e)); } finally { setStarting(null); }
  }
  return (
    <Screen>
      <BackButton label="More" />
      <PageTitle title="AI personas" subtitle="Chat partners and boss characters."
        actions={<Button size="sm" icon={(p) => <Plus {...p} />} onPress={() => setEditing({ form: EMPTY })}>New</Button>} />
      <ErrorNote message={error ?? sbError} onRetry={reload} />
      {loading ? <Loading /> : (data?.personas ?? []).map((p) => (
        <Card key={p.persona_id} style={{ gap: 10 }}>
          <Row gap={12}>
            <Avatar name={p.name} size={44} />
            <View style={{ flex: 1, gap: 4 }}>
              <T variant="title">{p.name}</T>
              <Row wrap gap={4}><StatusPill status={p.status} /><Pill tone="brand">{p.language_code}</Pill><Pill>{p.register}</Pill><Pill>{p.spelling_style}</Pill></Row>
            </View>
          </Row>
          <T variant="small" tone={color.stone600}>{p.scenario}</T>
          <Row>
            <Button size="sm" variant="secondary" onPress={() => setEditing({ id: p.persona_id, form: { ...p, opening_line: p.opening_line ?? "" } })}>Edit</Button>
            <Button size="sm" variant="ghost" loading={starting === p.persona_id} icon={(ip) => <MessageCircle {...ip} />} onPress={() => test(p.persona_id)}>Test chat</Button>
          </Row>
        </Card>
      ))}
      <Sheet open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? "Edit persona" : "New persona"}>
        {editing && <PersonaForm key={editing.id ?? "new"} initial={editing.form} personaId={editing.id} languages={langs.data?.languages ?? []} onSaved={() => { setEditing(null); reload(); }} />}
      </Sheet>
    </Screen>
  );
}
