import { useState } from "react";
import { View } from "react-native";
import type { DatasetEntry, EntryCategory, EntryStatus, Language, Register, SlangStatus, SpellingStyle } from "@/interface";
import { CATEGORIES, ENTRY_STATUSES, REGISTERS, SLANG_STATUSES, SPELLING_STYLES } from "@/interface";
import { api, errMsg } from "@/lib/axios";
import { Button, ErrorNote, Field, Input, Select, T, Textarea } from "../ui";

export type EntryDraft = Pick<DatasetEntry, "language_code" | "text" | "standard_form" | "meaning_en" | "register" | "spelling_style" | "category" | "context" | "tags" | "slang_status"> & { status?: EntryStatus };

export const blankEntry = (language_code = "tl-taglish"): EntryDraft => ({
  language_code, text: "", standard_form: "", meaning_en: "", register: "casual", spelling_style: "casual_chat",
  category: "phrase", context: "", tags: [], slang_status: "current",
});

const pretty = (s: string) => s.replace(/_/g, " ");

/** Create (no entryId) or edit an entry. Admins can also set status. Port of frontend/src/components/dataset/EntryForm.tsx. */
export default function EntryForm({ initial, entryId, languages, isAdmin, onSaved, submitLabel }: {
  initial: EntryDraft; entryId?: string; languages: Language[]; isAdmin: boolean; onSaved: (e: DatasetEntry) => void; submitLabel?: string;
}) {
  const [v, setV] = useState<EntryDraft>(initial);
  const [tags, setTags] = useState(initial.tags.join(", "));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof EntryDraft>(k: K, val: EntryDraft[K]) => setV({ ...v, [k]: val });

  async function save() {
    setBusy(true); setError(null);
    const body: Partial<EntryDraft> & { tags: string[] } = {
      ...v, standard_form: v.standard_form || null, meaning_en: v.meaning_en || null, context: v.context || null,
      tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
    };
    if (!isAdmin || !v.status) delete body.status;
    try {
      const { data } = entryId
        ? await api.patch<{ entry: DatasetEntry }>(`/api/contributor/entries/${entryId}`, body)
        : await api.post<{ entry: DatasetEntry }>("/api/contributor/entries", body);
      onSaved(data.entry);
    } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  }

  return (
    <View style={{ gap: 14 }}>
      <Field label="Text (how people actually say/type it)"><Input value={v.text} onChangeText={(t) => set("text", t)} placeholder="Sana all" maxLength={500} /></Field>
      <Field label="Standard form"><Input value={v.standard_form ?? ""} onChangeText={(t) => set("standard_form", t)} placeholder="Sana lahat" /></Field>
      <Field label="Meaning (English)"><Input value={v.meaning_en ?? ""} onChangeText={(t) => set("meaning_en", t)} placeholder="I wish everyone had that" /></Field>
      <Field label="Language">
        <Select label="Language" value={v.language_code} onChange={(x) => set("language_code", x)} options={languages.map((l) => ({ value: l.language_code, label: l.name }))} />
      </Field>
      <Field label="Category"><Select<EntryCategory> label="Category" value={v.category} onChange={(x) => set("category", x)} options={CATEGORIES.map((c) => ({ value: c, label: pretty(c) }))} /></Field>
      <Field label="Register"><Select<Register> label="Register" value={v.register} onChange={(x) => set("register", x)} options={REGISTERS} /></Field>
      <Field label="Spelling style"><Select<SpellingStyle> label="Spelling style" value={v.spelling_style} onChange={(x) => set("spelling_style", x)} options={SPELLING_STYLES} /></Field>
      <Field label="Slang status" hint="Dated slang is only used when a learner asks for it.">
        <Select<SlangStatus> label="Slang status" value={v.slang_status} onChange={(x) => set("slang_status", x)} options={SLANG_STATUSES.map((s) => ({ value: s, label: s }))} />
      </Field>
      <Field label="Tags (comma separated)"><Input value={tags} onChangeText={setTags} placeholder="food, gc, family" autoCapitalize="none" /></Field>
      <Field label="Context / when to use it"><Textarea value={v.context ?? ""} onChangeText={(t) => set("context", t)} placeholder="Reply in the barkada GC when someone flexes" /></Field>
      {isAdmin && (
        <Field label="Status">
          <Select<EntryStatus> label="Status" value={v.status ?? "approved"} onChange={(x) => set("status", x)} options={ENTRY_STATUSES.map((s) => ({ value: s, label: pretty(s) }))} />
        </Field>
      )}
      <ErrorNote message={error} />
      <Button size="lg" loading={busy} disabled={!v.text.trim()} onPress={save}>{submitLabel ?? (entryId ? "Save changes" : "Add entry")}</Button>
      {!isAdmin && <T variant="xs" center>{entryId ? "Edits to approved entries go back to review." : "New entries go to the review queue."}</T>}
    </View>
  );
}
