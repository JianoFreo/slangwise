import { ArrowUpRight, BookOpen, Clock, GraduationCap } from "lucide-react";
import type { Course } from "../../../../interface";
import { LEVEL_LABEL } from "../../../../interface";
import { Pill, ProgressBar, cx } from "../../../../components/ui";
import CourseCover, { categoryIcon, categoryLabel } from "../../../../components/CourseCover";

export default function CourseCard({ course, onOpen }: { course: Course; onOpen: () => void }) {
  const soon = course.language_status === "coming_soon";
  const total = course.lesson_count ?? 0;
  const done = course.completed_count ?? 0;
  return (
    <button
      onClick={onOpen} disabled={soon}
      className={cx("group relative flex w-full flex-col gap-4 rounded-2xl border border-stone-200/80 bg-white p-5 text-left shadow-soft transition duration-200",
        soon ? "cursor-not-allowed opacity-60" : "hover:-translate-y-1 hover:border-stone-300 hover:shadow-lift active:translate-y-0")}
    >
      <div className="flex items-start justify-between gap-3">
        <CourseCover category={course.category} />
        {!soon && <ArrowUpRight aria-hidden className="size-5 text-stone-300 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand-600" />}
      </div>
      <div className="min-w-0">
        <h3 className="font-display text-lg leading-tight font-bold">{course.title}</h3>
        {course.description && <p className="mt-1.5 line-clamp-2 text-sm text-stone-500">{course.description}</p>}
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Pill tone="brand">{course.language_name ?? course.language_code}</Pill>
        <Pill><span className="inline-flex items-center gap-1 [&_svg]:size-3">{categoryIcon(course.category)}{categoryLabel(course.category)}</span></Pill>
        <Pill>{LEVEL_LABEL[course.level]}</Pill>
        {course.course_type === "full_path" && <Pill tone="stone">Full path</Pill>}
        {soon && <Pill tone="amber">Coming soon</Pill>}
        {course.language_status === "beta" && <Pill tone="amber">Beta</Pill>}
        {course.enrollment_status === "completed" && <Pill tone="emerald"><GraduationCap aria-hidden />Completed</Pill>}
      </div>
      <div className="mt-auto flex items-center gap-4 border-t border-stone-100 pt-3 text-xs font-medium text-stone-500">
        <span className="inline-flex items-center gap-1"><Clock className="size-3.5" aria-hidden />~{course.estimated_days} {course.estimated_days === 1 ? "day" : "days"}</span>
        <span className="inline-flex items-center gap-1"><BookOpen className="size-3.5" aria-hidden />{total} {total === 1 ? "lesson" : "lessons"}</span>
        {course.enrolled && total > 0 && (
          <span className="ml-auto flex w-24 items-center gap-2"><ProgressBar value={done / total} className="h-1.5" /><span className="tabular-nums">{done}/{total}</span></span>
        )}
      </div>
    </button>
  );
}
