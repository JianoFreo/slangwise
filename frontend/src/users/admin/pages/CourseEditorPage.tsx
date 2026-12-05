import CourseCover from "../../../components/CourseCover";
import { AlertTriangle, ArrowLeft, Trash2 } from "lucide-react";
import { Pencil } from "lucide-react";
import { useState } from "react";
import { api, errMsg } from "../../../lib/axios";
import { useApi } from "../../../lib/useApi";
import type { CourseTree, Exercise, Language, Lesson, Persona, Unit } from "../../../interface";
import { EXERCISE_TYPES } from "../../../interface";
import { Button, Card, Empty, ErrorNote, Field, Input, Loading, Modal, Pill, Select, StatusPill, Textarea, cx } from "../../../components/ui";
import DragList from "../../../components/DragList";
import CourseForm, { type CourseFormValue } from "../components/Courses/CourseForm";
import ExerciseEditor from "../components/Courses/ExerciseEditor";
import AiLessonDraftButton from "../components/Courses/AiLessonDraftButton";
import AiExercisesButton from "../components/Courses/AiExercisesButton";

const NEXT_STATUS: Record<string, { status: string; label: string; variant: "primary" | "secondary" | "success" | "danger" }[]> = {
  draft: [{ status: "in_review", label: "Submit for review", variant: "secondary" }, { status: "archived", label: "Archive", variant: "danger" }],
  in_review: [{ status: "published", label: "Publish", variant: "success" }, { status: "draft", label: "Back to draft", variant: "secondary" }, { status: "archived", label: "Archive", variant: "danger" }],
  published: [{ status: "draft", label: "Unpublish (to draft)", variant: "secondary" }, { status: "archived", label: "Archive", variant: "danger" }],
  archived: [{ status: "draft", label: "Restore to draft", variant: "secondary" }],
};
const typeLabel = (t: string) => EXERCISE_TYPES.find((x) => x.value === t)?.label ?? t;

function LessonSettings({ lesson, units, personas, onSaved, onDeleted }: {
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
    if (!confirm(`Delete lesson "${lesson.title}" and its exercises?`)) return;
    try { await api.delete(`/api/admin/lessons/${lesson.lesson_id}`); onDeleted(); } catch (e) { setError(errMsg(e)); }
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2"><Field label="Lesson title"><Input value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} /></Field></div>
      <div className="sm:col-span-2"><Field label="Intro (markdown: **bold**, *italic*)"><Textarea value={v.intro_md} onChange={(e) => setV({ ...v, intro_md: e.target.value })} /></Field></div>
      <Field label="XP reward"><Input type="number" min={0} max={500} value={v.xp_reward} onChange={(e) => setV({ ...v, xp_reward: Number(e.target.value) })} /></Field>
      <Field label="Unit">
        <Select value={lesson.unit_id} onChange={(e) => move(e.target.value)}>{units.map((u) => <option key={u.unit_id} value={u.unit_id}>{u.title}</option>)}</Select>
      </Field>
      <label className="flex items-center gap-2 font-semibold sm:col-span-2">
        <input type="checkbox" className="h-5 w-5" checked={v.is_boss} onChange={(e) => setV({ ...v, is_boss: e.target.checked })} /> Boss lesson (persona chat, graded by AI)
      </label>
      {v.is_boss && (
        <>
          <Field label="Boss persona">
            <Select value={v.boss_persona_id} onChange={(e) => setV({ ...v, boss_persona_id: e.target.value })}>
              <option value="">Pick a persona…</option>
              {personas.map((p) => <option key={p.persona_id} value={p.persona_id}>{p.name} ({p.language_code})</option>)}
            </Select>
          </Field>
          <Field label="Pass score (Tunog Tao)"><Input type="number" min={1} max={100} value={v.boss_pass_score} onChange={(e) => setV({ ...v, boss_pass_score: Number(e.target.value) })} /></Field>
          <Field label="Minimum learner replies"><Input type="number" min={1} max={30} value={v.boss_min_turns} onChange={(e) => setV({ ...v, boss_min_turns: Number(e.target.value) })} /></Field>
        </>
      )}
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <Button size="sm" loading={busy} onClick={save}>Save lesson</Button>
        <Button size="sm" variant="danger" onClick={remove}>Delete lesson</Button>
      </div>
      <div className="sm:col-span-2"><ErrorNote message={error} /></div>
    </div>
  );
}

export default function CourseEditorPage({ courseId, onBack }: { courseId: string; onBack: () => void }) {
  const { data, error, loading, reload } = useApi<{ course: CourseTree & { units: (Unit & { lessons: (Lesson & { exercises: Exercise[] })[] })[] } }>(`/api/admin/courses/${courseId}`, [courseId]);
  const langs = useApi<{ languages: Language[] }>("/api/admin/languages");
  const personas = useApi<{ personas: Persona[] }>("/api/admin/personas");
  const [selected, setSelected] = useState<string | null>(null);
  const [editingCourse, setEditingCourse] = useState(false);
  const [exerciseModal, setExerciseModal] = useState<{ exercise: Exercise | null } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [newUnit, setNewUnit] = useState({ title: "", situation: "" });

  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorNote message={error ?? "Not found"} onRetry={reload} />;
  const course = data.course;
  const allLessons = course.units.flatMap((u) => u.lessons);
  const lesson = (allLessons.find((l) => l.lesson_id === selected) ?? null) as (Lesson & { exercises: Exercise[] }) | null;

  const act = async (fn: () => Promise<unknown>) => {
    setActionError(null); setBusy(true);
    try { await fn(); await reload(); } catch (e) { setActionError(errMsg(e)); } finally { setBusy(false); }
  };
  async function setStatus(status: string) {
    setProblems([]); setActionError(null);
    try { await api.patch(`/api/admin/courses/${courseId}/status`, { status }); await reload(); }
    catch (e) {
      const p = (e as { response?: { data?: { problems?: string[] } } }).response?.data?.problems;
      if (p) setProblems(p); else setActionError(errMsg(e));
    }
  }
  async function saveCourse(v: CourseFormValue) {
    await act(() => api.patch(`/api/admin/courses/${courseId}`, v));
    setEditingCourse(false);
  }

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="group inline-flex items-center gap-1.5 text-sm font-medium text-stone-500 hover:text-ink"><ArrowLeft className="size-4 transition group-hover:-translate-x-0.5" aria-hidden />Courses</button>
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <CourseCover category={course.category} size="lg" />
            <div>
              <h1 className="font-display text-3xl font-semibold leading-tight">{course.title}</h1>
              <div className="mt-1 flex flex-wrap gap-1.5"><StatusPill status={course.status} /><Pill>v{course.version}</Pill><Pill tone="brand">{course.language_name}</Pill><Pill>{course.course_type.replace("_", " ")}</Pill><Pill>{course.course_id}</Pill></div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="ghost" onClick={() => setEditingCourse(true)}><Pencil aria-hidden />Details</Button>
            {(NEXT_STATUS[course.status] ?? []).map((s) => <Button key={s.status} size="sm" variant={s.variant} onClick={() => setStatus(s.status)}>{s.label}</Button>)}
            {course.status === "draft" && <Button size="sm" variant="danger" onClick={() => { if (confirm("Delete this course permanently?")) act(() => api.delete(`/api/admin/courses/${courseId}`)).then(onBack); }}>Delete</Button>}
          </div>
        </div>
        {problems.length > 0 && (
          <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><p className="flex items-center gap-1.5 font-semibold"><AlertTriangle className="size-4" aria-hidden />Not ready to publish:</p><ul className="ml-5 list-disc">{problems.map((p) => <li key={p}>{p}</li>)}</ul></div>
        )}
        <div className="mt-3"><ErrorNote message={actionError} /></div>
      </Card>

      {course.course_type === "full_path" ? (
        <Empty title="This is a full path">Order its courses on the Paths page.</Empty>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          {/* ---- tree ---- */}
          <div className="space-y-3">
            <div className="flex items-center justify-between"><h2 className="font-display text-xl font-semibold">Units & lessons</h2>
              <AiLessonDraftButton course={course} onDone={reload} /></div>
            <DragList
              items={course.units} getId={(u) => u.unit_id}
              onReorder={(ids) => act(() => api.put(`/api/admin/courses/${courseId}/units/order`, { ids }))}
              render={(u, handle) => (
                <Card className="p-3">
                  <div className="flex items-center gap-2">
                    {handle}
                    <div className="min-w-0 flex-1">
                      <input aria-label="Unit title" defaultValue={u.title} onBlur={(e) => e.target.value !== u.title && act(() => api.patch(`/api/admin/units/${u.unit_id}`, { title: e.target.value }))}
                        className="w-full rounded-lg bg-transparent px-1 font-semibold outline-none focus:bg-stone-50" />
                      <input aria-label="Situation" placeholder="Situation (e.g. Jeepney)" defaultValue={u.situation ?? ""} onBlur={(e) => e.target.value !== (u.situation ?? "") && act(() => api.patch(`/api/admin/units/${u.unit_id}`, { situation: e.target.value || null }))}
                        className="w-full rounded-lg bg-transparent px-1 text-xs text-stone-500 outline-none focus:bg-stone-50" />
                    </div>
                    <Button size="sm" variant="ghost" aria-label="Delete unit" onClick={() => confirm(`Delete unit "${u.title}" and all its lessons?`) && act(() => api.delete(`/api/admin/units/${u.unit_id}`))}><Trash2 className="text-rose-600" aria-hidden /></Button>
                  </div>
                  <DragList
                    className="mt-2 pl-4"
                    items={u.lessons} getId={(l) => l.lesson_id}
                    onReorder={(ids) => act(() => api.put(`/api/admin/units/${u.unit_id}/lessons/order`, { ids }))}
                    render={(l, h) => (
                      <div onClick={() => setSelected(l.lesson_id)} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && setSelected(l.lesson_id)}
                        className={cx("flex cursor-pointer items-center gap-2 rounded-xl border px-2 py-1.5 text-sm", selected === l.lesson_id ? "border-brand-500 bg-brand-50 ring-2 ring-brand-500/15" : "border-stone-200 bg-white hover:border-stone-300")}>
                        {h}<span className="flex-1 font-semibold">{l.title}</span><span className="text-xs text-stone-400">{l.is_boss ? "boss" : `${l.exercises.length} ex`}</span>
                      </div>
                    )}
                  />
                  <Button size="sm" variant="ghost" className="mt-1" onClick={() => act(async () => { const { data: r } = await api.post(`/api/admin/units/${u.unit_id}/lessons`, { title: "New lesson" }); setSelected(r.lesson.lesson_id); })}>+ Lesson</Button>
                </Card>
              )}
            />
            <Card className="space-y-2 p-3">
              <p className="text-sm font-semibold">Add unit</p>
              <div className="flex flex-wrap gap-2">
                <Input className="min-w-40 flex-1" placeholder="Title (e.g. Day 1: Jeepney)" value={newUnit.title} onChange={(e) => setNewUnit({ ...newUnit, title: e.target.value })} />
                <Input className="w-40" placeholder="Situation" value={newUnit.situation} onChange={(e) => setNewUnit({ ...newUnit, situation: e.target.value })} />
                <Button size="sm" disabled={!newUnit.title.trim() || busy} onClick={() => act(() => api.post(`/api/admin/courses/${courseId}/units`, { title: newUnit.title, situation: newUnit.situation || null })).then(() => setNewUnit({ title: "", situation: "" }))}>Add</Button>
              </div>
            </Card>
          </div>

          {/* ---- lesson panel ---- */}
          <div className="space-y-3">
            {!lesson ? <Empty title="Pick a lesson">Select a lesson on the left to edit it and its exercises.</Empty> : (
              <>
                <Card key={lesson.lesson_id}>
                  <LessonSettings lesson={lesson} units={course.units} personas={personas.data?.personas ?? []} onSaved={reload} onDeleted={() => { setSelected(null); reload(); }} />
                </Card>
                {!lesson.is_boss && (
                  <Card>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-xl font-semibold">Exercises</h3>
                      <div className="flex flex-wrap gap-2">
                        <AiExercisesButton lessonId={lesson.lesson_id} languageCode={course.language_code} onDone={reload} />
                        <Button size="sm" onClick={() => setExerciseModal({ exercise: null })}>+ Exercise</Button>
                      </div>
                    </div>
                    {!lesson.exercises.length ? <p className="text-sm text-stone-500">No exercises yet.</p> : (
                      <DragList
                        items={lesson.exercises} getId={(e) => e.exercise_id}
                        onReorder={(ids) => act(() => api.put(`/api/admin/lessons/${lesson.lesson_id}/exercises/order`, { ids }))}
                        render={(ex, h) => (
                          <div className="flex items-start gap-2 rounded-xl border border-stone-200 bg-white p-2">
                            {h}
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap gap-1"><Pill tone="brand">{typeLabel(ex.type)}</Pill>{ex.ai_graded && <Pill tone="amber">AI graded</Pill>}{ex.linked_entry_ids.length > 0 && <Pill>{ex.linked_entry_ids.length} entries</Pill>}</div>
                              <p className="mt-1 text-sm font-semibold">{ex.prompt}</p>
                            </div>
                            <Button size="sm" variant="ghost" onClick={() => setExerciseModal({ exercise: ex })}>Edit</Button>
                            <Button size="sm" variant="ghost" aria-label="Delete exercise" onClick={() => confirm("Delete exercise?") && act(() => api.delete(`/api/admin/exercises/${ex.exercise_id}`))}><Trash2 className="text-rose-600" aria-hidden /></Button>
                          </div>
                        )}
                      />
                    )}
                  </Card>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <Modal open={editingCourse} onClose={() => setEditingCourse(false)} title="Course details">
        <CourseForm initial={course} languages={langs.data?.languages ?? []} onSubmit={saveCourse} busy={busy} submitLabel="Save" />
      </Modal>
      <Modal open={!!exerciseModal && !!lesson} onClose={() => setExerciseModal(null)} title={exerciseModal?.exercise ? "Edit exercise" : "New exercise"} wide>
        {exerciseModal && lesson && (
          <ExerciseEditor lessonId={lesson.lesson_id} languageCode={course.language_code} exercise={exerciseModal.exercise}
            onCancel={() => setExerciseModal(null)} onSaved={() => { setExerciseModal(null); reload(); }} />
        )}
      </Modal>
    </div>
  );
}
