import { useState } from "react";
import { RefreshControl, View } from "react-native";
import { ChevronRight, Plus } from "lucide-react-native";
import type { Course, Language } from "@/interface";
import { api, errMsg } from "@/lib/axios";
import { useApi } from "@/lib/useApi";
import CourseCover from "@/components/CourseCover";
import { Button, Card, Empty, ErrorNote, Loading, PageTitle, Pill, Row, Screen, Sheet, StatusPill, T, Tabs } from "@/components/ui";
import { color } from "@/theme/tokens";
import CourseForm, { type CourseFormValue } from "../components/Courses/CourseForm";
import { go } from "../Admin";

type Row_ = Course & { enrolled_count: number; lesson_count: number };
type Filter = "all" | "draft" | "in_review" | "published" | "archived";

export default function CoursesPage() {
  const courses = useApi<{ courses: Row_[] }>("/api/admin/courses");
  const langs = useApi<{ languages: Language[] }>("/api/admin/languages");
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create(v: CourseFormValue) {
    setBusy(true); setError(null);
    try {
      const { data } = await api.post<{ course: Course }>("/api/admin/courses", v);
      setOpen(false); courses.refresh();
      go("course", { id: data.course.course_id });
    } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  }
  const list = (courses.data?.courses ?? []).filter((c) => filter === "all" || c.status === filter);
  return (
    <Screen refreshControl={<RefreshControl refreshing={courses.refreshing} onRefresh={courses.refresh} tintColor={color.brand600} />}>
      <PageTitle title="Courses" subtitle="Draft, in review, published, archived." actions={<Button size="sm" icon={(p) => <Plus {...p} />} onPress={() => setOpen(true)}>New</Button>} />
      <ErrorNote message={courses.error} onRetry={courses.reload} />
      <Tabs scrollable value={filter} onChange={setFilter} items={[{ value: "all", label: "All" }, { value: "draft", label: "Draft" }, { value: "in_review", label: "In review" }, { value: "published", label: "Published" }, { value: "archived", label: "Archived" }]} />
      {courses.loading || langs.loading ? <Loading /> : !list.length ? <Empty title="No courses here." /> : list.map((c) => (
        <Card key={c.course_id} onPress={() => go("course", { id: c.course_id })} style={{ gap: 10, padding: 14 }}>
          <Row gap={12}>
            <CourseCover category={c.category} size="sm" />
            <View style={{ flex: 1 }}>
              <T weight="semibold">{c.title}</T>
              <T variant="xs" tone={color.stone400}>{c.course_id} · {c.slug}</T>
            </View>
            <ChevronRight size={18} color={color.stone300} />
          </Row>
          <Row wrap gap={6}>
            <StatusPill status={c.status} />
            <Pill tone="brand">{c.language_name ?? c.language_code}</Pill>
            <Pill>{c.course_type.replace("_", " ")}</Pill>
            <Pill>{`${c.lesson_count} lessons`}</Pill>
            <Pill>{`${c.enrolled_count} learners`}</Pill>
            <Pill>{`v${c.version}`}</Pill>
          </Row>
        </Card>
      ))}
      <Sheet open={open} onClose={() => setOpen(false)} title="New course">
        <CourseForm languages={langs.data?.languages ?? []} onSubmit={create} busy={busy} submitLabel="Create draft" />
        <ErrorNote message={error} />
      </Sheet>
    </Screen>
  );
}
