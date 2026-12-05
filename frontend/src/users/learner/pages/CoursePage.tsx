import { useState } from "react";
import { Link } from "react-router";
import { api, errMsg } from "../../../lib/axios";
import { useApi } from "../../../lib/useApi";
import type { CourseTree, Lesson } from "../../../interface";
import { LEVEL_LABEL } from "../../../interface";
import { Button, Card, ErrorNote, Loading, Pill, ProgressBar, cx } from "../../../components/ui";
import Mascot from "../../../components/Mascot";
import { useLearner } from "../Learner";

type MapCourse = Omit<CourseTree, "path_courses"> & { path_courses: (Omit<CourseTree, "lesson_count" | "completed_count"> & { lesson_count: number; completed_count: number })[] };

function LessonNode({ lesson, index, onOpen }: { lesson: Lesson; index: number; onOpen: () => void }) {
  const st = lesson.status ?? "locked";
  const offset = ["ml-0", "ml-10", "ml-16", "ml-10"][index % 4];
  return (
    <div className={cx("flex items-center gap-3", offset)}>
      <button
        onClick={onOpen} disabled={st === "locked"} aria-label={`${lesson.title} (${st})`}
        className={cx(
          "flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-b-[6px] text-2xl font-extrabold transition",
          lesson.is_boss && "h-20 w-20 text-3xl",
          st === "completed" && "border-amber-600 bg-sun-400 text-ink",
          (st === "available" || st === "started") && "animate-wiggle border-jeep-700 bg-jeep-500 text-white hover:scale-105",
          st === "locked" && "cursor-not-allowed border-stone-400 bg-stone-200 text-stone-400",
        )}
      >
        {st === "completed" ? "✓" : st === "locked" ? "🔒" : lesson.is_boss ? lesson.persona?.avatar_emoji ?? "🥊" : "▶"}
      </button>
      <div>
        <p className={cx("font-extrabold", st === "locked" && "text-stone-400")}>{lesson.title}</p>
        <p className="text-xs font-bold text-stone-500">
          {lesson.is_boss ? `Boss · pass ${lesson.boss_pass_score}+` : `${lesson.exercise_count ?? 0} exercises`} · +{lesson.xp_reward} XP
          {st === "completed" && lesson.best_score ? ` · best ${lesson.best_score}` : ""}
        </p>
      </div>
    </div>
  );
}

export default function CoursePage({ courseId }: { courseId: string }) {
  const { go, refreshProfile } = useLearner();
  const { data, error, loading, reload } = useApi<{ course: MapCourse }>(`/api/learner/courses/${courseId}`, [courseId]);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  if (loading) return <Loading />;
  if (error || !data) return <ErrorNote message={error ?? "Not found"} onRetry={reload} />;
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
    <div className="mx-auto max-w-3xl space-y-6">
      <button onClick={() => go("courses")} className="text-sm font-bold text-stone-500 hover:underline">← All courses</button>
      <Card className="bg-gradient-to-br from-sun-100 via-white to-sky-50">
        <div className="flex flex-wrap items-start gap-4">
          <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-white text-5xl shadow-sm" aria-hidden>{course.cover_emoji}</span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap gap-1">
              <Pill tone="sky">{course.language_name}</Pill><Pill>{LEVEL_LABEL[course.level]}</Pill><Pill>~{course.estimated_days} days</Pill>
            </div>
            <h1 className="mt-1 font-display text-3xl font-extrabold leading-tight">{course.title}</h1>
            <p className="text-stone-600">{course.description}</p>
          </div>
        </div>
        {course.enrolled && lessons.length > 0 && (
          <div className="mt-4 flex items-center gap-3"><ProgressBar value={done / lessons.length} /><span className="text-sm font-extrabold">{done}/{lessons.length}</span></div>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          {!course.enrolled && <Button size="lg" loading={busy} onClick={enroll}>Start course</Button>}
          {course.enrolled && next && <Button size="lg" onClick={() => go("lesson", { id: next.lesson_id })}>{done ? "Continue" : "Start first lesson"}</Button>}
          {course.certificate && <Link to={`/cert/${course.certificate.certificate_id}`}><Button size="lg" variant="success">🎓 View certificate</Button></Link>}
        </div>
        <div className="mt-3"><ErrorNote message={actionError} /></div>
      </Card>

      {course.course_type === "full_path" ? (
        <div className="space-y-3">
          <h2 className="font-display text-2xl font-extrabold">Courses in this path</h2>
          {course.path_courses.map((c, i) => (
            <Card key={c.course_id} className="flex items-center gap-3">
              <span className="font-display text-2xl font-extrabold text-stone-300">{i + 1}</span>
              <span className="text-3xl" aria-hidden>{c.cover_emoji}</span>
              <div className="min-w-0 flex-1"><p className="font-extrabold">{c.title}</p>
                {c.lesson_count > 0 && <ProgressBar value={c.completed_count / c.lesson_count} className="mt-1" />}</div>
              <Button size="sm" variant="secondary" onClick={() => go("course", { id: c.course_id })}>Open</Button>
            </Card>
          ))}
        </div>
      ) : (
        course.units.map((u) => (
          <section key={u.unit_id} className="space-y-4">
            <div className="rounded-2xl bg-jeep-500 px-4 py-3 text-white">
              <p className="text-xs font-extrabold uppercase opacity-80">{u.situation}</p>
              <h2 className="font-display text-xl font-extrabold">{u.title}</h2>
            </div>
            <div className="space-y-4 pl-2">{u.lessons.map((l, i) => <LessonNode key={l.lesson_id} lesson={l} index={i} onOpen={() => go("lesson", { id: l.lesson_id })} />)}</div>
          </section>
        ))
      )}
      {course.certificate === null && course.enrolled && lessons.length > 0 && (
        <div className="flex items-center gap-3 rounded-3xl border-2 border-dashed border-sun-400 p-4">
          <Mascot size={48} />
          <p className="text-sm font-bold text-stone-600">Finish every lesson{lessons.some((l) => l.is_boss) ? " and beat the boss" : ""} to earn <span className="text-jeep-600">{course.certificate_title ?? "your certificate"}</span>.</p>
        </div>
      )}
    </div>
  );
}
