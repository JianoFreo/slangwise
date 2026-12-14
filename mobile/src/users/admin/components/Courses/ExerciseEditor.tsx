import { useState } from "react";
import { Pressable, View } from "react-native";
import { X } from "lucide-react-native";
import type { AttemptResult, Exercise, ExerciseContent, ExerciseType } from "@/interface";
import { EXERCISE_TYPES } from "@/interface";
import { api, errMsg } from "@/lib/axios";
import ExerciseView from "@/components/exercise/ExerciseView";
import { Button, Card, ErrorNote, Field, Input, Row, Select, T, Textarea } from "@/components/ui";
import { color } from "@/theme/tokens";
import EntryPicker from "./EntryPicker";

const FREE = new Set<ExerciseType>(["fix_the_textbook", "translate_casual"]);
const norm = (s: string) => s.toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}\s'-]/gu, " ").replace(/\s+/g, " ").trim();

const HINTS: Record<ExerciseType, string> = {
  textbook_vs_totoo: "Two options: the stiff textbook line and what people really say. Set Textbook/Totoo for the reveal card.",
  fill_particle: "Sentence with ___ where the particle goes; options are particles.",
  decode_text: "Prompt shows a textspeak/slang message; options are possible meanings.",
  hidden_meaning: "Prompt sets the scene; options are what the speaker really means.",
  pick_the_laugh: "Options are laughs (haha, hehe, HAHAHA, HSHAHSHA, crying-laughing)...",
  listen_and_choose: "Speak text is read aloud with the device voice; options are meanings.",
  reply_to_gc: "Add the group chat messages; options are possible replies.",
  fix_the_textbook: "Learner rewrites the textbook line casually. Accepted variants are checked first, then AI grades.",
  translate_casual: "Learner translates casually. Accepted variants are checked first, then AI grades.",
};

function Radio({ on, onPress, label }: { on: boolean; onPress: () => void; label: string }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={onPress} hitSlop={8}
      style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: on ? color.emerald500 : color.stone300, alignItems: "center", justifyContent: "center" }}>
      {on && <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: color.emerald500 }} />}
    </Pressable>
  );
}

/** Per-type exercise form with a live preview of what the learner sees. Port of the web ExerciseEditor. */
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
  const gc = c.gc_messages ?? [];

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
    <View style={{ gap: 14 }}>
      <Field label="Type" hint={HINTS[type]}>
        <Select<ExerciseType> label="Exercise type" value={type} onChange={(t) => { setType(t); setPreview(null); }}
          options={EXERCISE_TYPES.map((t) => ({ value: t.value, label: `${t.label}${t.freeText ? " (free text, AI graded)" : ""}` }))} />
      </Field>
      <Field label="Prompt"><Textarea value={prompt} onChangeText={(t) => { setPrompt(t); setPreview(null); }} /></Field>

      {type === "fill_particle" && <Field label="Sentence (use ___ for the blank)"><Input value={c.sentence ?? ""} onChangeText={(t) => set({ sentence: t })} /></Field>}
      {type === "listen_and_choose" && <Field label="Text to speak"><Input value={c.speak_text ?? ""} onChangeText={(t) => set({ speak_text: t })} /></Field>}
      {type === "reply_to_gc" && (
        <Field label="Group chat messages">
          <View style={{ gap: 8 }}>
            {gc.map((m, i) => (
              <Row key={i}>
                <View style={{ width: 96 }}><Input placeholder="From" value={m.from} onChangeText={(t) => set({ gc_messages: gc.map((x, j) => (j === i ? { ...x, from: t } : x)) })} /></View>
                <View style={{ flex: 1 }}><Input placeholder="Message" value={m.text} onChangeText={(t) => set({ gc_messages: gc.map((x, j) => (j === i ? { ...x, text: t } : x)) })} /></View>
                <Button variant="ghost" size="sm" accessibilityLabel="Remove message" icon={(p) => <X {...p} />} onPress={() => set({ gc_messages: gc.filter((_, j) => j !== i) })} />
              </Row>
            ))}
            <Button variant="secondary" size="sm" style={{ alignSelf: "flex-start" }} onPress={() => set({ gc_messages: [...gc, { from: "", text: "" }] })}>+ Message</Button>
          </View>
        </Field>
      )}
      {(type === "fix_the_textbook" || type === "textbook_vs_totoo") && (
        <Field label="Textbook line"><Input value={c.textbook ?? ""} onChangeText={(t) => set({ textbook: t })} /></Field>
      )}

      {!free ? (
        <Field label="Options (tap the circle of the correct one)">
          <View style={{ gap: 8 }}>
            {options.map((o, i) => (
              <Row key={i}>
                <Radio on={!!o && c.answer === o} onPress={() => o && set({ answer: o })} label={`Option ${i + 1} is correct`} />
                <View style={{ flex: 1 }}>
                  <Input value={o} placeholder={`Option ${i + 1}`} onChangeText={(t) => {
                    const next = [...options]; const was = next[i]; next[i] = t;
                    set({ options: next, answer: c.answer === was ? t : c.answer });
                  }} />
                </View>
                <Button variant="ghost" size="sm" disabled={options.length <= 2} accessibilityLabel="Remove option" icon={(p) => <X {...p} />}
                  onPress={() => set({ options: options.filter((_, j) => j !== i), answer: c.answer === o ? undefined : c.answer })} />
              </Row>
            ))}
            {options.length < 6 && <Button variant="secondary" size="sm" style={{ alignSelf: "flex-start" }} onPress={() => set({ options: [...options, ""] })}>+ Option</Button>}
          </View>
        </Field>
      ) : (
        <>
          <Field label="Reference answer (most natural)"><Input value={c.reference ?? ""} onChangeText={(t) => set({ reference: t })} /></Field>
          <Field label="Accepted variants (one per line)" hint="Matched ignoring case and punctuation before the AI is called.">
            <Textarea value={(c.accepted ?? []).join("\n")} onChangeText={(t) => set({ accepted: t.split("\n").map((s) => s.trim()).filter(Boolean) })} />
          </Field>
        </>
      )}
      {type === "textbook_vs_totoo" && <Field label="Totoo (what people say, for the reveal card)"><Input value={c.totoo ?? ""} onChangeText={(t) => set({ totoo: t })} /></Field>}
      <Field label="Explanation (shown after answering)"><Textarea value={c.explanation ?? ""} onChangeText={(t) => set({ explanation: t })} /></Field>
      <Field label="Linked dataset entries" hint="The approved entries this exercise teaches.">
        <EntryPicker languageCode={languageCode} value={linked} onChange={setLinked} />
      </Field>

      <View style={{ gap: 8 }}>
        <T variant="xs" weight="semibold" style={{ textTransform: "uppercase" }}>Live preview (learner view)</T>
        <Card style={{ backgroundColor: color.paper }}>
          <ExerciseView
            key={`${type}-${previewKey}`}
            exercise={{ exercise_id: exercise?.exercise_id ?? "preview", type, prompt: prompt || "Your prompt here", content: c }}
            onSubmit={previewCheck} result={preview} languageCode={languageCode}
          />
          {preview && <Button variant="ghost" size="sm" style={{ marginTop: 12 }} onPress={() => { setPreview(null); setPreviewKey((k) => k + 1); }}>Reset preview</Button>}
        </Card>
      </View>

      <ErrorNote message={error} />
      <Row>
        <Button loading={busy} onPress={save} style={{ flex: 1 }}>{exercise ? "Save exercise" : "Add exercise"}</Button>
        <Button variant="ghost" onPress={onCancel}>Cancel</Button>
      </Row>
    </View>
  );
}
