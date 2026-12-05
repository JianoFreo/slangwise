import { useMemo, useState } from "react";
import { useApi } from "../../../lib/useApi";
import type { Course, Language } from "../../../interface";
import { Empty, ErrorNote, Input, Loading, PageTitle, Pill, Tabs } from "../../../components/ui";
import { categoryIcon, categoryLabel } from "../../../components/CourseCover";
import { Search } from "lucide-react";
import CourseCard from "../components/Catalog/CourseCard";
import { useLearner } from "../Learner";


export default function CatalogPage() {
  const { go, profile } = useLearner();
  const mine = profile?.user.learning_language ?? null;
  const { data, error, loading, reload } = useApi<{ courses: Course[]; languages: Language[] }>("/api/learner/courses");
  const [filter, setFilter] = useState<"all" | "mine">("all");
  const [q, setQ] = useState("");
  // the language being learned is listed first; the rest follow as "also available"
  const languages = [...(data?.languages ?? [])].sort((a, b) => Number(b.language_code === mine) - Number(a.language_code === mine));
  const courses = useMemo(() => (data?.courses ?? []).filter((c) => (filter === "all" || c.enrolled) && (!q || `${c.title} ${c.description ?? ""}`.toLowerCase().includes(q.toLowerCase()))), [data, filter, q]);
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
      {courses.length === 0 && <Empty title={q ? `Nothing matches "${q}"` : "You haven't started a course yet"}>{q ? "Try a different word." : "Pick one from All courses to begin."}</Empty>}
      {languages.map((lang) => {
        const list = courses.filter((c) => c.language_code === lang.language_code);
        if (!list.length && lang.status !== "coming_soon") return null;
        if (!list.length && filter === "mine") return null;
        const cats = [...new Set(list.map((c) => c.category))];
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
              cats.map((cat) => (
                <div key={cat} className="space-y-2">
                  <h3 className="flex items-center gap-1.5 text-sm font-medium text-stone-500 [&_svg]:size-4">{categoryIcon(cat)}{categoryLabel(cat)}</h3>
                  <div className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {list.filter((c) => c.category === cat).map((c) => <CourseCard key={c.course_id} course={c} onOpen={() => go("course", { id: c.course_id })} />)}
                  </div>
                </div>
              ))
            )}
          </section>
        );
      })}
    </div>
  );
}
