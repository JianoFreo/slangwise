import { useState } from "react";
import { View } from "react-native";
import type { Lesson, Persona, Unit } from "@/interface";
import { api, errMsg } from "@/lib/axios";
import { confirm } from "@/lib/confirm";
import { Button, Checkbox, ErrorNote, Field, Input, Row, Select, Textarea } from "@/components/ui";

const num = (t: string) => Number(t.replace(/\D/g, "")) || 0;

/** Lesson title, intro, XP, unit and boss settings. */
export default function LessonSettings({ lesson, units, personas, onSaved, onDeleted }: {
  lesson: Lesson; units: Unit[]; personas: Persona[]; onSaved: () => void; onDeleted: () => void;
}) {
  const [v, setV] = useState({
    title: lesson.title, intro_md: lesson.intro_md ?? "", xp_reward: lesson.xp_reward, is_boss: lesson.is_boss,
    boss_persona_id: lesson.boss_persona_id ?? "", boss_pass_score: lesson.boss_pass_score, boss_min_turns: lesson.boss_min_turns,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setBusy(true); setError(null);
    try {
      await api.patch(`/api/admin/lessons/${lesson.lesson_id}`, { ...v, boss_persona_id: v.boss_persona_id || null, intro_md: v.intro_md || null });
      onSaved();
    } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  }
  async function move(unit_id: string) {
    try { await api.patch(`/api/admin/lessons/${lesson.lesson_id}/move`, { unit_id }); onSaved(); } catch (e) { setError(errMsg(e)); }
  }
  async function remove() {
    if (!(await confirm(`Delete lesson "${lesson.title}" and its exercises?`))) return;
    try { await api.delete(`/api/admin/lessons/${lesson.lesson_id}`); onDeleted(); } catch (e) { setError(errMsg(e)); }
  }

  return (
    <View style={{ gap: 14 }}>
      <Field label="Lesson title"><Input value={v.title} onChangeText={(t) => setV({ ...v, title: t })} /></Field>
      <Field label="Intro (markdown: **bold**, *italic*)"><Textarea value={v.intro_md} onChangeText={(t) => setV({ ...v, intro_md: t })} /></Field>
      <Row gap={10} style={{ alignItems: "flex-start" }}>
        <View style={{ flex: 1 }}><Field label="XP reward"><Input keyboardType="number-pad" value={String(v.xp_reward)} onChangeText={(t) => setV({ ...v, xp_reward: num(t) })} /></Field></View>
        <View style={{ flex: 2 }}>
          <Field label="Unit"><Select label="Unit" value={lesson.unit_id} onChange={move} options={units.map((u) => ({ value: u.unit_id, label: u.title }))} /></Field>
        </View>
      </Row>
      <Checkbox value={v.is_boss} onChange={(b) => setV({ ...v, is_boss: b })} label="Boss lesson (persona chat, graded by AI)" />
      {v.is_boss && (
        <>
          <Field label="Boss persona">
            <Select label="Boss persona" value={v.boss_persona_id} placeholder="Pick a persona..." onChange={(id) => setV({ ...v, boss_persona_id: id })}
              options={personas.map((p) => ({ value: p.persona_id, label: `${p.name} (${p.language_code})` }))} />
          </Field>
          <Row gap={10} style={{ alignItems: "flex-start" }}>
            <View style={{ flex: 1 }}><Field label="Pass score"><Input keyboardType="number-pad" value={String(v.boss_pass_score)} onChangeText={(t) => setV({ ...v, boss_pass_score: num(t) })} /></Field></View>
            <View style={{ flex: 1 }}><Field label="Min. replies"><Input keyboardType="number-pad" value={String(v.boss_min_turns)} onChangeText={(t) => setV({ ...v, boss_min_turns: num(t) })} /></Field></View>
          </Row>
        </>
      )}
      <ErrorNote message={error} />
      <Row>
        <Button size="sm" loading={busy} onPress={save}>Save lesson</Button>
        <Button size="sm" variant="danger" onPress={remove}>Delete lesson</Button>
      </Row>
    </View>
  );
}
