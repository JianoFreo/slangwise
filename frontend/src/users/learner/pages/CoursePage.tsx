import { useState } from "react";
import { Link } from "react-router";
import { api, errMsg } from "../../../lib/axios";
import { useApi } from "../../../lib/useApi";
import type { CourseTree, Lesson } from "../../../interface";
import { LEVEL_LABEL } from "../../../interface";
import { Button, Card, ErrorNote, Loading, Pill, ProgressBar, cx } from "../../../components/ui";
import { ArrowLeft, Check, ChevronRight, Clock, GraduationCap, Lock, Play, Swords, Trophy } from "lucide-react";
import CourseCover from "../../../components/CourseCover";
import { useLearner } from "../Learner";

type MapCourse = Omit<CourseTree, "path_courses"> & { path_courses: (Omit<CourseTree, "lesson_count" | "completed_count"> & { lesson_count: number; completed_count: number })[] };

function LessonNode({ lesson, last, onOpen }: { lesson: Lesson; last: boolean; onOpen: () => void }) {
  const st = lesson.status ?? "locked";
  const open = st === "available" || st === "started";
  const locked = st === "locked";
  return (
    <li className="relative flex gap-4">
      {!last && <span aria-hidden className={cx("absolute top-12 bottom-[-12px] left-[23px] w-0.5", st === "completed" ? "bg-emerald-300" : "bg-stone-200")} />}
      <span className={cx(
        "relative z-10 grid size-12 shrink-0 place-items-center rounded-full ring-4 ring-paper transition [&_svg]:size-5",
        st === "completed" && "bg-emerald-500 text-white",
        open && "bg-brand-600 text-white",
        locked && "bg-stone-200 text-stone-400",
      )}>
        {open && <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-brand-500/30 [animation-duration:2s]" />}
        {st === "completed" ? <Check strokeWidth={3} /> : locked ? <Lock /> : lesson.is_boss ? <Swords /> : <Play className="translate-x-px fill-current" />}
      </span>
      <button
        onClick={onOpen} disabled={locked} aria-label={`${lesson.title} (${st})`}
        className={cx(
          "group mb-3 flex min-w-0 flex-1 items-center gap-3 rounded-2xl border p-4 text-left transition duration-200",
          locked ? "cursor-not-allowed border-transparent" : "border-stone-200/80 bg-white shadow-soft hover:-translate-y-0.5 hover:shadow-lift active:scale-[0.99]",
          open && "border-brand-200 ring-4 ring-brand-500/10",
        )}
      >
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className={cx("font-semibold", locked && "text-stone-400")}>{lesson.title}</span>
            {lesson.is_boss && <Pill tone="rose">Final chat</Pill>}
          </span>
          <span className="mt-0.5 block text-xs text-stone-500">
            {lesson.is_boss ? `Pass with ${lesson.boss_pass_score}+` : `${lesson.exercise_count ?? 0} exercises`} · +{lesson.xp_reward} XP
            {st === "completed" && lesson.best_score ? ` · best ${lesson.best_score}` : ""}
          </span>
        </span>
        {!locked && <ChevronRight aria-hidden className="size-5 text-stone-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />}
      </button>
    </li>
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
    <div className="mx-auto max-w-3xl space-y-8">
      <button onClick={() => go("courses")} className="group inline-flex items-center gap-1.5 text-sm font-medium text-stone-500 hover:text-ink"><ArrowLeft className="size-4 transition group-hover:-translate-x-0.5" aria-hidden />All courses</button>
      <Card className="relative overflow-hidden p-6 sm:p-8">
        <div aria-hidden className="bg-dots absolute inset-0 [mask-image:linear-gradient(to_bottom_left,black,transparent_60%)]" />
        <div className="relative flex flex-wrap items-start gap-5">
          <CourseCover category={course.category} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap gap-1.5">
              <Pill tone="brand">{course.language_name}</Pill><Pill>{LEVEL_LABEL[course.level]}</Pill><Pill><Clock aria-hidden />~{course.estimated_days} days</Pill>
            </div>
            <h1 className="mt-3 font-display text-3xl leading-tight font-bold sm:text-4xl">{course.title}</h1>
            <p className="mt-2 text-stone-600">{course.description}</p>
          </div>
        </div>
        {course.enrolled && lessons.length > 0 && (
          <div className="relative mt-6 flex items-center gap-3"><ProgressBar value={done / lessons.length} /><span className="text-sm font-medium text-stone-600 tabular-nums">{done}/{lessons.length}</span></div>
        )}
        <div className="relative mt-6 flex flex-wrap gap-2">
          {!course.enrolled && <Button size="lg" loading={busy} onClick={enroll}>Start course</Button>}
          {course.enrolled && next && <Button size="lg" onClick={() => go("lesson", { id: next.lesson_id })}>{done ? "Continue" : "Start first lesson"}<ChevronRight aria-hidden /></Button>}
          {course.certificate && <Link to={`/cert/${course.certificate.certificate_id}`}><Button size="lg" variant="success"><GraduationCap aria-hidden />View certificate</Button></Link>}
        </div>
        <div className="mt-3"><ErrorNote message={actionError} /></div>
      </Card>

      {course.course_type === "full_path" ? (
        <div className="space-y-3">
          <h2 className="font-display text-xl font-bold">Courses in this path</h2>
          <div className="stagger space-y-3">
          {course.path_courses.map((c, i) => (
            <Card key={c.course_id} interactive onClick={() => go("course", { id: c.course_id })} className="flex items-center gap-4 p-4">
              <span className="w-6 text-center font-display text-xl font-bold text-stone-300 tabular-nums">{i + 1}</span>
              <CourseCover category={c.category} />
              <div className="min-w-0 flex-1"><p className="font-semibold">{c.title}</p>
                {c.lesson_count > 0 && <ProgressBar value={c.completed_count / c.lesson_count} className="mt-2 h-1.5" />}</div>
              <ChevronRight className="size-5 text-stone-300" aria-hidden />
            </Card>
          ))}
          </div>
        </div>
      ) : (
        course.units.map((u) => (
          <section key={u.unit_id} className="space-y-4">
            <div>
              {u.situation && <p className="text-xs font-semibold tracking-wide text-brand-600 uppercase">{u.situation}</p>}
              <h2 className="font-display text-xl font-bold">{u.title}</h2>
            </div>
            <ol className="stagger">{u.lessons.map((l, i) => <LessonNode key={l.lesson_id} lesson={l} last={i === u.lessons.length - 1} onOpen={() => go("lesson", { id: l.lesson_id })} />)}</ol>
          </section>
        ))
      )}
      {course.certificate === null && course.enrolled && lessons.length > 0 && (
        <div className="flex items-center gap-3 rounded-2xl border border-dashed border-stone-300 bg-white/60 p-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700"><Trophy className="size-5" aria-hidden /></span>
          <p className="text-sm text-stone-600">Finish every lesson{lessons.some((l) => l.is_boss) ? " and beat the boss" : ""} to earn <span className="font-semibold text-ink">{course.certificate_title ?? "your certificate"}</span>.</p>
        </div>
      )}
    </div>
  );
}
