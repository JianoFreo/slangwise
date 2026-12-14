import { useState } from "react";
import { Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { Check, ChevronRight, Clock, GraduationCap, Lock, Play, Swords, Trophy } from "lucide-react-native";
import type { CourseTree, Lesson } from "@/interface";
import { LEVEL_LABEL } from "@/interface";
import { api, errMsg } from "@/lib/axios";
import { useApi } from "@/lib/useApi";
import BackButton from "@/components/BackButton";
import CourseCover from "@/components/CourseCover";
import { Button, Card, ErrorNote, Loading, Pill, ProgressBar, Row, Screen, T } from "@/components/ui";
import { color, radius, shadow } from "@/theme/tokens";
import { useLearner } from "../Learner";

type MapCourse = Omit<CourseTree, "path_courses"> & { path_courses: (Omit<CourseTree, "lesson_count" | "completed_count"> & { lesson_count: number; completed_count: number })[] };

function LessonNode({ lesson, last, onOpen }: { lesson: Lesson; last: boolean; onOpen: () => void }) {
  const st = lesson.status ?? "locked";
  const open = st === "available" || st === "started";
  const locked = st === "locked";
  const Icon = st === "completed" ? Check : locked ? Lock : lesson.is_boss ? Swords : Play;
  return (
    <View style={{ flexDirection: "row", gap: 14 }}>
      {!last && <View style={[s.line, st === "completed" && { backgroundColor: color.emerald300 }]} />}
      <View style={[s.node, st === "completed" && { backgroundColor: color.emerald500 }, open && { backgroundColor: color.brand600 }]}>
        <Icon size={20} color={locked ? color.stone400 : color.white} strokeWidth={st === "completed" ? 3 : 2} />
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`${lesson.title} (${st})`} accessibilityState={{ disabled: locked }} disabled={locked} onPress={onOpen}
        style={({ pressed }) => [s.lesson, locked ? s.lessonLocked : s.lessonOpen, open && s.lessonNext, pressed && { transform: [{ scale: 0.99 }] }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <Row gap={6} wrap>
            <T weight="semibold" tone={locked ? color.stone400 : color.ink}>{lesson.title}</T>
            {lesson.is_boss && <Pill tone="rose">Final chat</Pill>}
          </Row>
          <T variant="xs">
            {lesson.is_boss ? `Pass with ${lesson.boss_pass_score}+` : `${lesson.exercise_count ?? 0} exercises`} · +{lesson.xp_reward} XP
            {st === "completed" && lesson.best_score ? ` · best ${lesson.best_score}` : ""}
          </T>
        </View>
        {!locked && <ChevronRight size={20} color={color.stone300} />}
      </Pressable>
    </View>
  );
}

/** Course map: enrol, lesson path, certificate. Port of frontend/src/users/learner/pages/CoursePage.tsx. */
export default function CoursePage({ courseId }: { courseId: string }) {
  const { go, refreshProfile } = useLearner();
  const { data, error, loading, reload, refresh, refreshing } = useApi<{ course: MapCourse }>(`/api/learner/courses/${courseId}`, [courseId]);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  if (loading) return <Screen><Loading /></Screen>;
  if (error || !data) return <Screen><BackButton label="All courses" /><ErrorNote message={error ?? "Not found"} onRetry={reload} /></Screen>;
  const course = data.course;
  const lessons = course.units.flatMap((u) => u.lessons);
  const done = lessons.filter((l) => l.status === "completed").length;
  const next = lessons.find((l) => l.status === "available" || l.status === "started");

  async function enroll() {
    setBusy(true); setActionError(null);
    try { await api.post(`/api/learner/courses/${course.course_id}/enroll`); await reload(); refreshProfile(); }
    catch (e) { setActionError(errMsg(e)); } finally { setBusy(false); }
  }

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.brand600} />}>
      <BackButton label="All courses" />
      <Card style={{ gap: 14 }}>
        <Row gap={14} style={{ alignItems: "flex-start" }}>
          <CourseCover category={course.category} size="lg" />
          <Row wrap gap={6} style={{ flex: 1 }}>
            <Pill tone="brand">{course.language_name ?? course.language_code}</Pill>
            <Pill>{LEVEL_LABEL[course.level]}</Pill>
            <Pill icon={(p) => <Clock {...p} />}>{`~${course.estimated_days} days`}</Pill>
          </Row>
        </Row>
        <T variant="h1">{course.title}</T>
        {!!course.description && <T tone={color.stone600}>{course.description}</T>}
        {course.enrolled && lessons.length > 0 && (
          <Row><ProgressBar value={done / lessons.length} /><T variant="small" weight="medium">{done}/{lessons.length}</T></Row>
        )}
        {!course.enrolled && <Button size="lg" loading={busy} onPress={enroll}>Start course</Button>}
        {course.enrolled && next && (
          <Button size="lg" iconRight={(p) => <ChevronRight {...p} />} onPress={() => go("lesson", { id: next.lesson_id })}>{done ? "Continue" : "Start first lesson"}</Button>
        )}
        {course.certificate && (
          <Button size="lg" variant="success" icon={(p) => <GraduationCap {...p} />}
            onPress={() => router.push({ pathname: "/cert/[id]", params: { id: course.certificate!.certificate_id } })}>View certificate</Button>
        )}
        <ErrorNote message={actionError} />
      </Card>

      {course.course_type === "full_path" ? (
        <View style={{ gap: 12 }}>
          <T variant="h3">Courses in this path</T>
          {course.path_courses.map((c, i) => (
            <Card key={c.course_id} onPress={() => go("course", { id: c.course_id })} style={{ flexDirection: "row", alignItems: "center", gap: 14, padding: 14 }}>
              <T variant="h3" tone={color.stone300} style={{ width: 22, textAlign: "center" }}>{i + 1}</T>
              <CourseCover category={c.category} />
              <View style={{ flex: 1, gap: 6 }}>
                <T weight="semibold">{c.title}</T>
                {c.lesson_count > 0 && <ProgressBar value={c.completed_count / c.lesson_count} height={6} style={{ flex: 0 }} />}
              </View>
              <ChevronRight size={20} color={color.stone300} />
            </Card>
          ))}
        </View>
      ) : (
        course.units.map((u) => (
          <View key={u.unit_id} style={{ gap: 14 }}>
            <View>
              {!!u.situation && <T variant="xs" weight="semibold" tone={color.brand600} style={{ textTransform: "uppercase", letterSpacing: 0.6 }}>{u.situation}</T>}
              <T variant="h3">{u.title}</T>
            </View>
            <View>{u.lessons.map((l, i) => <LessonNode key={l.lesson_id} lesson={l} last={i === u.lessons.length - 1} onOpen={() => go("lesson", { id: l.lesson_id })} />)}</View>
          </View>
        ))
      )}
      {course.certificate === null && course.enrolled && lessons.length > 0 && (
        <View style={s.certHint}>
          <View style={s.trophy}><Trophy size={20} color={color.amber700} /></View>
          <T variant="small" tone={color.stone600} style={{ flex: 1 }}>
            Finish every lesson{lessons.some((l) => l.is_boss) ? " and beat the boss" : ""} to earn <T variant="small" weight="semibold">{course.certificate_title ?? "your certificate"}</T>.
          </T>
        </View>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  line: { position: "absolute", top: 48, bottom: -12, left: 23, width: 2, backgroundColor: color.stone200 },
  node: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: color.stone200, borderWidth: 4, borderColor: color.paper, zIndex: 1 },
  lesson: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, borderRadius: radius.lg, padding: 14, marginBottom: 12, borderWidth: 1 },
  lessonOpen: { borderColor: "rgba(231,229,228,0.8)", backgroundColor: color.white, ...shadow.soft },
  lessonLocked: { borderColor: "transparent" },
  lessonNext: { borderColor: color.brand200, borderWidth: 2 },
  certHint: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: radius.lg, borderWidth: 1, borderStyle: "dashed", borderColor: color.stone300, padding: 14 },
  trophy: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: color.amber100, alignItems: "center", justifyContent: "center" },
});
