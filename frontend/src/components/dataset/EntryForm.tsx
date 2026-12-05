import { useState } from "react";
import { api, errMsg } from "../../lib/axios";
import type { DatasetEntry, EntryCategory, EntryStatus, Language, Register, SlangStatus, SpellingStyle } from "../../interface";
import { CATEGORIES, ENTRY_STATUSES, REGISTERS, SLANG_STATUSES, SPELLING_STYLES } from "../../interface";
import { Button, ErrorNote, Field, Input, Select, Textarea } from "../ui";

export type EntryDraft = Pick<DatasetEntry, "language_code" | "text" | "standard_form" | "meaning_en" | "register" | "spelling_style" | "category" | "context" | "tags" | "slang_status"> & { status?: EntryStatus };

export const blankEntry = (language_code = "tl-taglish"): EntryDraft => ({
  language_code, text: "", standard_form: "", meaning_en: "", register: "casual", spelling_style: "casual_chat",
  category: "phrase", context: "", tags: [], slang_status: "current",
});

/** Create (no entryId) or edit an entry. Admins can also set status. */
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
    const body = {
      ...v, standard_form: v.standard_form || null, meaning_en: v.meaning_en || null, context: v.context || null,
      tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
      ...(isAdmin && v.status ? { status: v.status } : {}),
    };
    if (!isAdmin) delete body.status;
    try {
      const { data } = entryId
        ? await api.patch<{ entry: DatasetEntry }>(`/api/contributor/entries/${entryId}`, body)
        : await api.post<{ entry: DatasetEntry }>("/api/contributor/entries", body);
      onSaved(data.entry);
    } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2"><Field label="Text (how people actually say/type it)"><Input value={v.text} onChange={(e) => set("text", e.target.value)} placeholder="Sana all" maxLength={500} /></Field></div>
      <Field label="Standard form"><Input value={v.standard_form ?? ""} onChange={(e) => set("standard_form", e.target.value)} placeholder="Sana lahat" /></Field>
      <Field label="Meaning (English)"><Input value={v.meaning_en ?? ""} onChange={(e) => set("meaning_en", e.target.value)} placeholder="I wish everyone had that" /></Field>
      <Field label="Language">
        <Select value={v.language_code} onChange={(e) => set("language_code", e.target.value)}>
          {languages.map((l) => <option key={l.language_code} value={l.language_code}>{l.name}</option>)}
        </Select>
      </Field>
      <Field label="Category"><Select value={v.category} onChange={(e) => set("category", e.target.value as EntryCategory)}>{CATEGORIES.map((c) => <option key={c} value={c}>{c.replace(/_/g, " ")}</option>)}</Select></Field>
      <Field label="Register"><Select value={v.register} onChange={(e) => set("register", e.target.value as Register)}>{REGISTERS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}</Select></Field>
      <Field label="Spelling style"><Select value={v.spelling_style} onChange={(e) => set("spelling_style", e.target.value as SpellingStyle)}>{SPELLING_STYLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}</Select></Field>
      <Field label="Slang status" hint="Dated slang is only used when a learner asks for it."><Select value={v.slang_status} onChange={(e) => set("slang_status", e.target.value as SlangStatus)}>{SLANG_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</Select></Field>
      <Field label="Tags (comma separated)"><Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="food, gc, family" /></Field>
      <div className="sm:col-span-2"><Field label="Context / when to use it"><Textarea value={v.context ?? ""} onChange={(e) => set("context", e.target.value)} placeholder="Reply in the barkada GC when someone flexes" /></Field></div>
      {isAdmin && (
        <Field label="Status">
          <Select value={v.status ?? "approved"} onChange={(e) => set("status", e.target.value as EntryStatus)}>{ENTRY_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}</Select>
        </Field>
      )}
      <div className="sm:col-span-2"><ErrorNote message={error} /></div>
      <div className="sm:col-span-2 flex items-center gap-3">
        <Button loading={busy} disabled={!v.text.trim()} onClick={save}>{submitLabel ?? (entryId ? "Save changes" : "Add entry")}</Button>
        {!isAdmin && <span className="text-xs text-stone-500">{entryId ? "Edits to approved entries go back to review." : "New entries go to the review queue."}</span>}
      </div>
    </div>
  );
}
