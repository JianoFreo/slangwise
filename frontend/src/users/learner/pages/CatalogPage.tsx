import { useMemo, useState } from "react";
import { useApi } from "../../../lib/useApi";
import type { Course, CourseCategory, Language } from "../../../interface";
import { LEVEL_LABEL } from "../../../interface";
import { Empty, ErrorNote, Input, Loading, PageTitle, Pill, Tabs, cx } from "../../../components/ui";
import { categoryIcon, categoryLabel } from "../../../components/CourseCover";
import { Search } from "lucide-react";
import CourseCard from "../components/Catalog/CourseCard";
import { useLearner } from "../Learner";

const LEVEL_ORDER = Object.keys(LEVEL_LABEL);

export default function CatalogPage() {
  const { go, profile } = useLearner();
  const mine = profile?.user.learning_language ?? null;
  const { data, error, loading, reload } = useApi<{ courses: Course[]; languages: Language[] }>("/api/learner/courses");
  const [filter, setFilter] = useState<"all" | "mine">("all");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<CourseCategory | "all">("all");
  // the language being learned is listed first; the rest follow as "also available"
  const languages = [...(data?.languages ?? [])].sort((a, b) => Number(b.language_code === mine) - Number(a.language_code === mine));
  const courses = useMemo(() => (data?.courses ?? [])
    .filter((c) => (filter === "all" || c.enrolled) && (cat === "all" || c.category === cat)
      && (!q || `${c.title} ${c.description ?? ""}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level)), // beginner courses first
  [data, filter, cat, q]);
  const cats = [...new Set((data?.courses ?? []).map((c) => c.category))];
  if (loading) return <Loading />;
  if (error) return <ErrorNote message={error} onRetry={reload} />;

  return (
    <div className="space-y-6">
      <PageTitle title="Courses" subtitle="Real situations, not textbook grammar." />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="sm:w-72"><Tabs value={filter} onChange={setFilter} items={[{ value: "all", label: "All courses" }, { value: "mine", label: "My courses" }]} /></div>
        <div className="relative sm:ml-auto sm:w-72">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search courses" aria-label="Search courses" className="pl-9" />
        </div>
      </div>
      {cats.length > 1 && (
        <div className="-mt-2 flex flex-wrap gap-2" role="group" aria-label="Filter by topic">
          {(["all", ...cats] as const).map((c) => (
            <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}
              className={cx("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium ring-1 transition [&_svg]:size-4",
                cat === c ? "bg-ink text-white ring-ink" : "bg-white text-stone-600 ring-stone-200 hover:ring-stone-300")}>
              {c === "all" ? "All topics" : <>{categoryIcon(c)}{categoryLabel(c)}</>}
            </button>
          ))}
        </div>
      )}
      {courses.length === 0 && (q || cat !== "all"
        ? <Empty title={q ? `Nothing matches "${q}"` : "No courses in this topic here yet"}>Try a different word or topic.</Empty>
        : <Empty title="You haven't started a course yet">Pick one from All courses to begin.</Empty>)}
      {languages.map((lang) => {
        const list = courses.filter((c) => c.language_code === lang.language_code);
        if (!list.length && lang.status !== "coming_soon") return null;
        if (!list.length && (filter === "mine" || cat !== "all" || q)) return null;
        return (
          <section key={lang.language_code} className="space-y-4 pt-2">
            <div className="flex flex-wrap items-baseline gap-2">
              <h2 className="font-display text-2xl font-bold">{lang.name}</h2>
              {lang.language_code === mine && <Pill tone="brand">You're learning this</Pill>}
              {lang.status === "coming_soon" && <Pill tone="amber">Coming soon</Pill>}
              {lang.status === "beta" && <Pill tone="amber">Beta</Pill>}
              <span className="text-sm text-stone-500">{lang.region}</span>
            </div>
            {!list.length ? (
              <p className="rounded-2xl border border-dashed border-stone-300 bg-white/60 p-4 text-sm text-stone-500">Coming soon. {lang.description}</p>
            ) : (
              <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {list.map((c) => <CourseCard key={c.course_id} course={c} onOpen={() => go("course", { id: c.course_id })} />)}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
