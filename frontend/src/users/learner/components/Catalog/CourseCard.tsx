import type { Course } from "../../../../interface";
import { LEVEL_LABEL } from "../../../../interface";
import { Pill, ProgressBar, cx } from "../../../../components/ui";

export default function CourseCard({ course, onOpen }: { course: Course; onOpen: () => void }) {
  const soon = course.language_status === "coming_soon";
  const total = course.lesson_count ?? 0;
  const done = course.completed_count ?? 0;
  return (
    <button
      onClick={onOpen} disabled={soon}
      className={cx("group flex w-full flex-col gap-3 rounded-3xl border-2 bg-white p-4 text-left transition",
        soon ? "cursor-not-allowed border-stone-200 opacity-70" : "border-stone-200 hover:-translate-y-0.5 hover:border-brand-600 hover:shadow-md")}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-3xl" aria-hidden>{course.cover_emoji}</span>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-lg font-bold leading-tight">{course.title}</h3>
          <div className="mt-1 flex flex-wrap gap-1">
            <Pill tone="brand">{course.language_name ?? course.language_code}</Pill>
            <Pill>{LEVEL_LABEL[course.level]}</Pill>
            {course.course_type === "full_path" && <Pill tone="rose">Full path</Pill>}
            {soon && <Pill tone="amber">Coming soon</Pill>}
            {course.language_status === "beta" && <Pill tone="amber">Beta</Pill>}
            {course.enrollment_status === "completed" && <Pill tone="emerald">Completed 🎓</Pill>}
          </div>
        </div>
      </div>
      {course.description && <p className="line-clamp-2 text-sm text-stone-600">{course.description}</p>}
      <div className="mt-auto flex items-center gap-3 text-xs font-bold text-stone-500">
        <span>⏱️ ~{course.estimated_days} {course.estimated_days === 1 ? "day" : "days"}</span>
        <span>📚 {total} lessons</span>
      </div>
      {course.enrolled && total > 0 && (
        <div className="flex items-center gap-2"><ProgressBar value={done / total} /><span className="text-xs font-semibold text-stone-600">{done}/{total}</span></div>
      )}
    </button>
  );
}
