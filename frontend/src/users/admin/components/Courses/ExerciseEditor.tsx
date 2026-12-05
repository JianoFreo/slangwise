import { X } from "lucide-react";
import { useState } from "react";
import { api, errMsg } from "../../../../lib/axios";
import type { AttemptResult, Exercise, ExerciseContent, ExerciseType } from "../../../../interface";
import { EXERCISE_TYPES } from "../../../../interface";
import { Button, Card, ErrorNote, Field, Input, Select, Textarea, cx } from "../../../../components/ui";
import ExerciseView from "../../../../components/exercise/ExerciseView";
import EntryPicker from "./EntryPicker";

const FREE = new Set<ExerciseType>(["fix_the_textbook", "translate_casual"]);
const norm = (s: string) => s.toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}\s'-]/gu, " ").replace(/\s+/g, " ").trim();

const HINTS: Record<ExerciseType, string> = {
  textbook_vs_totoo: "Two options: the stiff textbook line and what people really say. Set Textbook/Totoo for the reveal card.",
  fill_particle: "Sentence with ___ where the particle goes; options are particles.",
  decode_text: "Prompt shows a textspeak/slang message; options are possible meanings.",
  hidden_meaning: "Prompt sets the scene; options are what the speaker really means.",
  pick_the_laugh: "Options are laughs (haha, hehe, HAHAHA, HSHAHSHA, crying-laughing)...",
  listen_and_choose: "Speak text is read aloud with the browser voice; options are meanings.",
  reply_to_gc: "Add the group chat messages; options are possible replies.",
  fix_the_textbook: "Learner rewrites the textbook line casually. Accepted variants are checked first, then AI grades.",
  translate_casual: "Learner translates casually. Accepted variants are checked first, then AI grades.",
};

/** Per-type exercise form with a live preview of what the learner sees. */
export default function ExerciseEditor({ lessonId, languageCode, exercise, onSaved, onCancel }: {
  lessonId: string; languageCode: string; exercise: Exercise | null; onSaved: (e: Exercise) => void; onCancel: () => void;
}) {
  const [type, setType] = useState<ExerciseType>(exercise?.type ?? "textbook_vs_totoo");
  const [prompt, setPrompt] = useState(exercise?.prompt ?? "");
  const [c, setC] = useState<ExerciseContent>(exercise?.content ?? { options: ["", ""] });
  const [linked, setLinked] = useState<string[]>(exercise?.linked_entry_ids ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<AttemptResult | null>(null);
  const [previewKey, setPreviewKey] = useState(0);
  const free = FREE.has(type);
  const set = (patch: Partial<ExerciseContent>) => { setC({ ...c, ...patch }); setPreview(null); };
  const options = c.options ?? [];

  function previewCheck(answer: string) {
    const correctAnswer = free ? c.reference ?? c.accepted?.[0] ?? null : c.answer ?? null;
    const match = free ? [c.reference, ...(c.accepted ?? [])].filter(Boolean).some((x) => norm(x!) === norm(answer)) : answer === c.answer;
    setPreview({
      is_correct: match, tunog_tao_score: free && match ? 95 : null,
      feedback: free && !match ? "(Preview) No exact match: in the real lesson the AI grader scores this." : null,
      explanation: c.explanation ?? null, correct_answer: correctAnswer, textbook: c.textbook ?? null,
      totoo: c.totoo ?? c.reference ?? (type === "textbook_vs_totoo" ? c.answer ?? null : null), graded_by: "rule",
    });
  }

  async function save() {
    setBusy(true); setError(null);
    const content: ExerciseContent = { ...c };
    if (free) delete content.options; else content.options = options.map((o) => o.trim()).filter(Boolean);
    if (!free) { delete content.accepted; delete content.reference; }
    for (const k of Object.keys(content) as (keyof ExerciseContent)[]) if (content[k] === "" || content[k] === undefined) delete content[k];
    const body = { type, prompt, content, linked_entry_ids: linked };
    try {
      const { data } = exercise
        ? await api.patch<{ exercise: Exercise }>(`/api/admin/exercises/${exercise.exercise_id}`, body)
        : await api.post<{ exercise: Exercise }>(`/api/admin/lessons/${lessonId}/exercises`, body);
      onSaved(data.exercise);
    } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-3">
        <Field label="Type" hint={HINTS[type]}>
          <Select value={type} onChange={(e) => { setType(e.target.value as ExerciseType); setPreview(null); }}>
            {EXERCISE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}{t.freeText ? " (free text, AI graded)" : ""}</option>)}
          </Select>
        </Field>
        <Field label="Prompt"><Textarea value={prompt} onChange={(e) => { setPrompt(e.target.value); setPreview(null); }} /></Field>

        {type === "fill_particle" && <Field label="Sentence (use ___ for the blank)"><Input value={c.sentence ?? ""} onChange={(e) => set({ sentence: e.target.value })} /></Field>}
        {type === "listen_and_choose" && <Field label="Text to speak"><Input value={c.speak_text ?? ""} onChange={(e) => set({ speak_text: e.target.value })} /></Field>}
        {type === "reply_to_gc" && (
          <Field label="Group chat messages">
            <div className="space-y-2">
              {(c.gc_messages ?? []).map((m, i) => (
                <div key={i} className="flex gap-2">
                  <Input className="w-32" placeholder="From" value={m.from} onChange={(e) => set({ gc_messages: (c.gc_messages ?? []).map((x, j) => (j === i ? { ...x, from: e.target.value } : x)) })} />
                  <Input placeholder="Message" value={m.text} onChange={(e) => set({ gc_messages: (c.gc_messages ?? []).map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })} />
                  <Button variant="ghost" size="sm" onClick={() => set({ gc_messages: (c.gc_messages ?? []).filter((_, j) => j !== i) })} aria-label="Remove message"><X aria-hidden /></Button>
                </div>
              ))}
              <Button variant="secondary" size="sm" onClick={() => set({ gc_messages: [...(c.gc_messages ?? []), { from: "", text: "" }] })}>+ Message</Button>
            </div>
          </Field>
        )}
        {(type === "fix_the_textbook" || type === "textbook_vs_totoo") && (
          <Field label="Textbook line"><Input value={c.textbook ?? ""} onChange={(e) => set({ textbook: e.target.value })} /></Field>
        )}

        {!free ? (
          <Field label="Options (pick the correct one)">
            <div className="space-y-2">
              {options.map((o, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input type="radio" name="answer" aria-label={`Option ${i + 1} is correct`} checked={!!o && c.answer === o} onChange={() => set({ answer: o })} className="h-5 w-5 accent-[var(--color-emerald-500)]" />
                  <Input value={o} placeholder={`Option ${i + 1}`} onChange={(e) => {
                    const next = [...options]; const was = next[i]; next[i] = e.target.value;
                    set({ options: next, answer: c.answer === was ? e.target.value : c.answer });
                  }} />
                  <Button variant="ghost" size="sm" disabled={options.length <= 2} onClick={() => set({ options: options.filter((_, j) => j !== i), answer: c.answer === o ? undefined : c.answer })} aria-label="Remove option"><X aria-hidden /></Button>
                </div>
              ))}
              {options.length < 6 && <Button variant="secondary" size="sm" onClick={() => set({ options: [...options, ""] })}>+ Option</Button>}
            </div>
          </Field>
        ) : (
          <>
            <Field label="Reference answer (most natural)"><Input value={c.reference ?? ""} onChange={(e) => set({ reference: e.target.value })} /></Field>
            <Field label="Accepted variants (one per line)" hint="Matched ignoring case and punctuation before the AI is called.">
              <Textarea value={(c.accepted ?? []).join("\n")} onChange={(e) => set({ accepted: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) })} />
            </Field>
          </>
        )}
        {type === "textbook_vs_totoo" && <Field label="Totoo (what people say, for the reveal card)"><Input value={c.totoo ?? ""} onChange={(e) => set({ totoo: e.target.value })} /></Field>}
        <Field label="Explanation (shown after answering)"><Textarea value={c.explanation ?? ""} onChange={(e) => set({ explanation: e.target.value })} /></Field>
        <Field label="Linked dataset entries" hint="The approved entries this exercise teaches.">
          <EntryPicker languageCode={languageCode} value={linked} onChange={setLinked} />
        </Field>
        <ErrorNote message={error} />
        <div className="flex gap-2">
          <Button loading={busy} onClick={save}>{exercise ? "Save exercise" : "Add exercise"}</Button>
          <Button variant="ghost" onClick={onCancel}>Cancel</Button>
        </div>
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold uppercase text-stone-500">Live preview (learner view)</p>
        <Card className={cx("sticky top-24 bg-paper")}>
          <ExerciseView
            key={`${type}-${previewKey}`}
            exercise={{ exercise_id: exercise?.exercise_id ?? "preview", type, prompt: prompt || "Your prompt here", content: c }}
            onSubmit={previewCheck} result={preview} languageCode={languageCode}
          />
          {preview && <Button variant="ghost" size="sm" className="mt-3" onClick={() => { setPreview(null); setPreviewKey((k) => k + 1); }}>Reset preview</Button>}
        </Card>
      </div>
    </div>
  );
}
