import { useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { Search } from "lucide-react-native";
import type { Course, CourseCategory, Language } from "@/interface";
import { LEVEL_LABEL } from "@/interface";
import { useApi } from "@/lib/useApi";
import { categoryLabel, categoryMeta } from "@/components/CourseCover";
import { Empty, ErrorNote, Input, Loading, PageTitle, Pill, Row, Screen, T, Tabs } from "@/components/ui";
import { color, radius } from "@/theme/tokens";
import CourseCard from "../components/Catalog/CourseCard";
import { useLearner } from "../Learner";

const LEVEL_ORDER = Object.keys(LEVEL_LABEL);

/** Port of frontend/src/users/learner/pages/CatalogPage.tsx. */
export default function CatalogPage() {
  const { go, profile } = useLearner();
  const mine = profile?.user.learning_language ?? null;
  const { data, error, loading, reload, refresh, refreshing } = useApi<{ courses: Course[]; languages: Language[] }>("/api/learner/courses");
  const [filter, setFilter] = useState<"all" | "mine">("all");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<CourseCategory | "all">("all");
  const languages = [...(data?.languages ?? [])].sort((a, b) => Number(b.language_code === mine) - Number(a.language_code === mine));
  const courses = useMemo(() => (data?.courses ?? [])
    .filter((c) => (filter === "all" || c.enrolled) && (cat === "all" || c.category === cat)
      && (!q || `${c.title} ${c.description ?? ""}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level)),
  [data, filter, cat, q]);
  const cats = [...new Set((data?.courses ?? []).map((c) => c.category))];

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.brand600} />}>
      <PageTitle title="Courses" subtitle="Real situations, not textbook grammar." />
      {loading ? <Loading /> : error ? <ErrorNote message={error} onRetry={reload} /> : (
        <>
          <Tabs value={filter} onChange={setFilter} items={[{ value: "all", label: "All courses" }, { value: "mine", label: "My courses" }]} />
          <View>
            <View style={{ position: "absolute", left: 12, top: 0, bottom: 0, justifyContent: "center", zIndex: 1 }} pointerEvents="none"><Search size={16} color={color.stone400} /></View>
            <Input value={q} onChangeText={setQ} placeholder="Search courses" accessibilityLabel="Search courses" style={{ paddingLeft: 36 }} autoCorrect={false} />
          </View>
          {cats.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} accessibilityLabel="Filter by topic">
              {(["all", ...cats] as const).map((c) => {
                const on = cat === c;
                const Icon = c === "all" ? null : categoryMeta(c).Icon;
                return (
                  <Pressable key={c} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setCat(c)}
                    style={{ flexDirection: "row", alignItems: "center", gap: 6, minHeight: 36, paddingHorizontal: 12, borderRadius: radius.full, borderWidth: 1, borderColor: on ? color.ink : color.stone200, backgroundColor: on ? color.ink : color.white }}>
                    {Icon && <Icon size={15} color={on ? color.white : color.stone600} />}
                    <T variant="small" weight="medium" tone={on ? color.white : color.stone600}>{c === "all" ? "All topics" : categoryLabel(c)}</T>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
          {courses.length === 0 && (q || cat !== "all"
            ? <Empty title={q ? `Nothing matches "${q}"` : "No courses in this topic here yet"}>Try a different word or topic.</Empty>
            : <Empty title="You haven't started a course yet">Pick one from All courses to begin.</Empty>)}
          {languages.map((lang) => {
            const list = courses.filter((c) => c.language_code === lang.language_code);
            if (!list.length && lang.status !== "coming_soon") return null;
            if (!list.length && (filter === "mine" || cat !== "all" || q)) return null;
            return (
              <View key={lang.language_code} style={{ gap: 12 }}>
                <Row wrap gap={8}>
                  <T variant="h2">{lang.name}</T>
                  {lang.language_code === mine && <Pill tone="brand">You're learning this</Pill>}
                  {lang.status === "coming_soon" && <Pill tone="amber">Coming soon</Pill>}
                  {lang.status === "beta" && <Pill tone="amber">Beta</Pill>}
                </Row>
                {!!lang.region && <T variant="small" style={{ marginTop: -8 }}>{lang.region}</T>}
                {!list.length ? (
                  <View style={{ borderRadius: radius.lg, borderWidth: 1, borderStyle: "dashed", borderColor: color.stone300, padding: 16 }}>
                    <T variant="small">Coming soon. {lang.description}</T>
                  </View>
                ) : list.map((c) => <CourseCard key={c.course_id} course={c} onOpen={() => go("course", { id: c.course_id })} />)}
              </View>
            );
          })}
        </>
      )}
    </Screen>
  );
}
