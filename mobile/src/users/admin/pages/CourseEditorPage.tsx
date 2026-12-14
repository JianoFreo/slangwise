import { useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { router } from "expo-router";
import { AlertTriangle, Pencil, Trash2 } from "lucide-react-native";
import type { CourseTree, Exercise, Language, Lesson, Persona, Unit } from "@/interface";
import { EXERCISE_TYPES } from "@/interface";
import { api, errMsg } from "@/lib/axios";
import { confirm } from "@/lib/confirm";
import { useApi } from "@/lib/useApi";
import BackButton from "@/components/BackButton";
import CourseCover from "@/components/CourseCover";
import ReorderList from "@/components/ReorderList";
import { Button, Card, Empty, ErrorNote, Input, Loading, Pill, Row, Screen, Sheet, StatusPill, T } from "@/components/ui";
import { color, font, radius } from "@/theme/tokens";
import CourseForm, { type CourseFormValue } from "../components/Courses/CourseForm";
import ExerciseEditor from "../components/Courses/ExerciseEditor";
import LessonSettings from "../components/Courses/LessonSettings";

type Variant = "primary" | "secondary" | "success" | "danger";
const NEXT_STATUS: Record<string, { status: string; label: string; variant: Variant }[]> = {
  draft: [{ status: "in_review", label: "Submit for review", variant: "secondary" }, { status: "archived", label: "Archive", variant: "danger" }],
  in_review: [{ status: "published", label: "Publish", variant: "success" }, { status: "draft", label: "Back to draft", variant: "secondary" }, { status: "archived", label: "Archive", variant: "danger" }],
  published: [{ status: "draft", label: "Unpublish (to draft)", variant: "secondary" }, { status: "archived", label: "Archive", variant: "danger" }],
  archived: [{ status: "draft", label: "Restore to draft", variant: "secondary" }],
};
const typeLabel = (t: string) => EXERCISE_TYPES.find((x) => x.value === t)?.label ?? t;
type EditorLesson = Lesson & { exercises: Exercise[] };
type EditorCourse = CourseTree & { units: (Unit & { lessons: EditorLesson[] })[] };

/** Saves on blur, like the web inline unit inputs. */
function InlineInput({ value, placeholder, onCommit, small, label }: { value: string; placeholder?: string; onCommit: (v: string) => void; small?: boolean; label: string }) {
  const [v, setV] = useState(value);
  return (
    <TextInput accessibilityLabel={label} value={v} placeholder={placeholder} placeholderTextColor={color.stone400} onChangeText={setV}
      onBlur={() => v !== value && onCommit(v)}
      style={{ fontFamily: small ? font.sans : font.sansSemibold, fontSize: small ? 12 : 15, color: small ? color.stone500 : color.ink, paddingVertical: 2, paddingHorizontal: 4, borderRadius: 6 }} />
  );
}

/** Course details, status workflow, units, lessons and exercises. Port of the web CourseEditorPage, one column. */
export default function CourseEditorPage({ courseId }: { courseId: string }) {
  const { data, error, loading, reload } = useApi<{ course: EditorCourse }>(`/api/admin/courses/${courseId}`, [courseId]);
  const langs = useApi<{ languages: Language[] }>("/api/admin/languages");
  const personas = useApi<{ personas: Persona[] }>("/api/admin/personas");
  const [selected, setSelected] = useState<string | null>(null);
  const [editingCourse, setEditingCourse] = useState(false);
  const [exerciseModal, setExerciseModal] = useState<{ exercise: Exercise | null } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [newUnit, setNewUnit] = useState({ title: "", situation: "" });

  if (loading && !data) return <Screen><Loading /></Screen>;
  if (error || !data) return <Screen><BackButton label="Courses" /><ErrorNote message={error ?? "Not found"} onRetry={reload} /></Screen>;
  const course = data.course;
  const allLessons = course.units.flatMap((u) => u.lessons);
  const lesson = allLessons.find((l) => l.lesson_id === selected) ?? null;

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
  async function deleteCourse() {
    if (!(await confirm("Delete this course permanently?"))) return;
    setActionError(null);
    try { await api.delete(`/api/admin/courses/${courseId}`); router.back(); } catch (e) { setActionError(errMsg(e)); }
  }

  const header = (
    <Card style={{ gap: 12 }}>
      <Row gap={12}>
        <CourseCover category={course.category} size="lg" />
        <T variant="h2" style={{ flex: 1 }}>{course.title}</T>
      </Row>
      <Row wrap gap={6}>
        <StatusPill status={course.status} /><Pill>{`v${course.version}`}</Pill><Pill tone="brand">{course.language_name ?? course.language_code}</Pill>
        <Pill>{course.course_type.replace("_", " ")}</Pill><Pill>{course.course_id}</Pill>
      </Row>
      <Row wrap>
        <Button size="sm" variant="ghost" icon={(p) => <Pencil {...p} />} onPress={() => setEditingCourse(true)}>Details</Button>
        {(NEXT_STATUS[course.status] ?? []).map((s) => <Button key={s.status} size="sm" variant={s.variant} onPress={() => setStatus(s.status)}>{s.label}</Button>)}
        {course.status === "draft" && <Button size="sm" variant="danger" onPress={deleteCourse}>Delete</Button>}
      </Row>
      {problems.length > 0 && (
        <View style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: color.amber200, backgroundColor: color.amber50, padding: 12, gap: 4 }}>
          <Row gap={6}><AlertTriangle size={16} color={color.amber800} /><T variant="small" weight="semibold" tone={color.amber800}>Not ready to publish:</T></Row>
          {problems.map((p) => <T key={p} variant="small" tone={color.amber800}>•  {p}</T>)}
        </View>
      )}
      <ErrorNote message={actionError} />
    </Card>
  );

  return (
    <Screen>
      {lesson ? <BackButton label="Units & lessons" onPress={() => setSelected(null)} /> : <BackButton label="Courses" />}
      {!lesson && header}

      {course.course_type === "full_path" ? (
        <Empty title="This is a full path">Order its courses on the Paths page.</Empty>
      ) : !lesson ? (
        <View style={{ gap: 12 }}>
          <T variant="h3">Units & lessons</T>
          <ReorderList
            items={course.units} getId={(u) => u.unit_id}
            onReorder={(ids) => act(() => api.put(`/api/admin/courses/${courseId}/units/order`, { ids }))}
            render={(u, handle) => (
              <Card style={{ padding: 12, gap: 8 }}>
                <Row>
                  {handle}
                  <View style={{ flex: 1 }}>
                    <InlineInput key={`t-${u.title}`} label="Unit title" value={u.title} onCommit={(title) => act(() => api.patch(`/api/admin/units/${u.unit_id}`, { title }))} />
                    <InlineInput key={`s-${u.situation}`} small label="Situation" placeholder="Situation (e.g. Jeepney)" value={u.situation ?? ""}
                      onCommit={(s) => act(() => api.patch(`/api/admin/units/${u.unit_id}`, { situation: s || null }))} />
                  </View>
                  <Button size="sm" variant="ghost" accessibilityLabel={`Delete unit ${u.title}`} icon={(p) => <Trash2 {...p} color={color.rose600} />}
                    onPress={async () => { if (await confirm(`Delete unit "${u.title}" and all its lessons?`)) act(() => api.delete(`/api/admin/units/${u.unit_id}`)); }} />
                </Row>
                <View style={{ paddingLeft: 8 }}>
                  <ReorderList
                    gap={6} items={u.lessons} getId={(l) => l.lesson_id}
                    onReorder={(ids) => act(() => api.put(`/api/admin/units/${u.unit_id}/lessons/order`, { ids }))}
                    render={(l, h) => (
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, borderRadius: radius.md, borderWidth: 1, borderColor: color.stone200, backgroundColor: color.white, paddingHorizontal: 6 }}>
                        {h}
                        <Pressable accessibilityRole="button" onPress={() => setSelected(l.lesson_id)} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8, minHeight: 48 }}>
                          <T variant="small" weight="semibold" tone={color.ink} style={{ flex: 1 }}>{l.title}</T>
                          <T variant="xs" tone={color.stone400}>{l.is_boss ? "boss" : `${l.exercises.length} ex`}</T>
                        </Pressable>
                      </View>
                    )}
                  />
                </View>
                <Button size="sm" variant="ghost" style={{ alignSelf: "flex-start" }}
                  onPress={() => act(async () => { const { data: r } = await api.post(`/api/admin/units/${u.unit_id}/lessons`, { title: "New lesson" }); setSelected(r.lesson.lesson_id); })}>+ Lesson</Button>
              </Card>
            )}
          />
          <Card style={{ gap: 10, padding: 14 }}>
            <T variant="small" weight="semibold" tone={color.ink}>Add unit</T>
            <Input placeholder="Title (e.g. Day 1: Jeepney)" value={newUnit.title} onChangeText={(t) => setNewUnit({ ...newUnit, title: t })} />
            <Input placeholder="Situation" value={newUnit.situation} onChangeText={(t) => setNewUnit({ ...newUnit, situation: t })} />
            <Button size="sm" disabled={!newUnit.title.trim() || busy}
              onPress={() => act(() => api.post(`/api/admin/courses/${courseId}/units`, { title: newUnit.title, situation: newUnit.situation || null })).then(() => setNewUnit({ title: "", situation: "" }))}>Add</Button>
          </Card>
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          <Card key={lesson.lesson_id}>
            <LessonSettings lesson={lesson} units={course.units} personas={personas.data?.personas ?? []} onSaved={reload} onDeleted={() => { setSelected(null); reload(); }} />
          </Card>
          <ErrorNote message={actionError} />
          {!lesson.is_boss && (
            <Card style={{ gap: 12 }}>
              <Row style={{ justifyContent: "space-between" }}>
                <T variant="h3">Exercises</T>
                <Button size="sm" onPress={() => setExerciseModal({ exercise: null })}>+ Exercise</Button>
              </Row>
              {!(lesson.exercises ?? []).length ? <T variant="small">No exercises yet.</T> : (
                <ReorderList
                  items={lesson.exercises ?? []} getId={(e) => e.exercise_id}
                  onReorder={(ids) => act(() => api.put(`/api/admin/lessons/${lesson.lesson_id}/exercises/order`, { ids }))}
                  render={(ex, h) => (
                    <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 6, borderRadius: radius.md, borderWidth: 1, borderColor: color.stone200, backgroundColor: color.white, padding: 8 }}>
                      {h}
                      <View style={{ flex: 1, gap: 4 }}>
                        <Row wrap gap={4}>
                          <Pill tone="brand">{typeLabel(ex.type)}</Pill>
                          {ex.ai_graded && <Pill tone="amber">AI graded</Pill>}
                          {ex.linked_entry_ids.length > 0 && <Pill>{`${ex.linked_entry_ids.length} entries`}</Pill>}
                        </Row>
                        <T variant="small" weight="semibold" tone={color.ink}>{ex.prompt}</T>
                        <Row>
                          <Button size="sm" variant="ghost" onPress={() => setExerciseModal({ exercise: ex })}>Edit</Button>
                          <Button size="sm" variant="ghost" accessibilityLabel="Delete exercise" icon={(p) => <Trash2 {...p} color={color.rose600} />}
                            onPress={async () => { if (await confirm("Delete exercise?")) act(() => api.delete(`/api/admin/exercises/${ex.exercise_id}`)); }} />
                        </Row>
                      </View>
                    </View>
                  )}
                />
              )}
            </Card>
          )}
        </View>
      )}

      <Sheet open={editingCourse} onClose={() => setEditingCourse(false)} title="Course details">
        <CourseForm initial={course} languages={langs.data?.languages ?? []} onSubmit={saveCourse} busy={busy} submitLabel="Save" />
      </Sheet>
      <Sheet open={!!exerciseModal && !!lesson} onClose={() => setExerciseModal(null)} title={exerciseModal?.exercise ? "Edit exercise" : "New exercise"}>
        {exerciseModal && lesson && (
          <ExerciseEditor lessonId={lesson.lesson_id} languageCode={course.language_code} exercise={exerciseModal.exercise}
            onCancel={() => setExerciseModal(null)} onSaved={() => { setExerciseModal(null); reload(); }} />
        )}
      </Sheet>
    </Screen>
  );
}
