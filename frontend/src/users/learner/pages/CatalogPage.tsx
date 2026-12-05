import { useMemo, useState } from "react";
import { useApi } from "../../../lib/useApi";
import type { Course, Language } from "../../../interface";
import { ErrorNote, Loading, PageTitle, Pill, Tabs } from "../../../components/ui";
import CourseCard from "../components/Catalog/CourseCard";
import { useLearner } from "../Learner";

const CATEGORY_LABEL: Record<string, string> = { survival: "🧭 Survival", relationships: "💞 Relationships", modern: "📱 Modern life", culture: "🎎 Culture", work: "💼 Work" };

export default function CatalogPage() {
  const { go } = useLearner();
  const { data, error, loading, reload } = useApi<{ courses: Course[]; languages: Language[] }>("/api/learner/courses");
  const [filter, setFilter] = useState<"all" | "mine">("all");
  const languages = data?.languages ?? [];
  const courses = useMemo(() => (data?.courses ?? []).filter((c) => filter === "all" || c.enrolled), [data, filter]);
  if (loading) return <Loading />;
  if (error) return <ErrorNote message={error} onRetry={reload} />;

  return (
    <div className="space-y-6">
      <PageTitle title="Courses" subtitle="Real situations, not textbook grammar." />
      <Tabs value={filter} onChange={setFilter} items={[{ value: "all", label: "All courses" }, { value: "mine", label: "My courses" }]} />
      {languages.map((lang) => {
        const list = courses.filter((c) => c.language_code === lang.language_code);
        if (!list.length && lang.status !== "coming_soon") return null;
        if (!list.length && filter === "mine") return null;
        const cats = [...new Set(list.map((c) => c.category))];
        return (
          <section key={lang.language_code} className="space-y-3">
            <div className="flex flex-wrap items-baseline gap-2">
              <h2 className="font-display text-2xl font-extrabold">{lang.name}</h2>
              {lang.status === "coming_soon" && <Pill tone="sun">Coming soon</Pill>}
              {lang.status === "beta" && <Pill tone="sun">Beta</Pill>}
              <span className="text-sm text-stone-500">{lang.region}</span>
            </div>
            {!list.length ? (
              <p className="rounded-2xl border-2 border-dashed border-stone-300 p-4 text-sm font-semibold text-stone-500">Abangan! {lang.description}</p>
            ) : (
              cats.map((cat) => (
                <div key={cat} className="space-y-2">
                  <h3 className="text-sm font-extrabold uppercase tracking-wide text-stone-500">{CATEGORY_LABEL[cat] ?? cat}</h3>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
