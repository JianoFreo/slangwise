import CourseCover from "../../../components/CourseCover";
import { Plus } from "lucide-react";
import { useState } from "react";
import { api, errMsg } from "../../../lib/axios";
import { useApi } from "../../../lib/useApi";
import type { Course, Language } from "../../../interface";
import { Button, ErrorNote, Loading, Modal, PageTitle, Pill, StatusPill, Tabs } from "../../../components/ui";
import CourseForm, { type CourseFormValue } from "../components/Courses/CourseForm";

type Row = Course & { enrolled_count: number; lesson_count: number };

export default function CoursesPage({ onOpen }: { onOpen: (id: string) => void }) {
  const courses = useApi<{ courses: Row[] }>("/api/admin/courses");
  const langs = useApi<{ languages: Language[] }>("/api/admin/languages");
  const [filter, setFilter] = useState<"all" | "draft" | "in_review" | "published" | "archived">("all");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create(v: CourseFormValue) {
    setBusy(true); setError(null);
    try {
      const { data } = await api.post<{ course: Course }>("/api/admin/courses", v);
      onOpen(data.course.course_id);
    } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  }
  if (courses.loading || langs.loading) return <Loading />;
  const list = (courses.data?.courses ?? []).filter((c) => filter === "all" || c.status === filter);
  return (
    <div className="space-y-4">
      <PageTitle title="Courses" subtitle="Draft, in review, published, archived." actions={<Button onClick={() => setOpen(true)}><Plus aria-hidden />New course</Button>} />
      <ErrorNote message={courses.error} onRetry={courses.reload} />
      <Tabs value={filter} onChange={setFilter} items={[{ value: "all", label: "All" }, { value: "draft", label: "Draft" }, { value: "in_review", label: "In review" }, { value: "published", label: "Published" }, { value: "archived", label: "Archived" }]} />
      <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 text-left text-xs font-medium text-stone-500">
            <tr><th className="p-3">Course</th><th className="p-3">Language</th><th className="p-3">Type</th><th className="p-3">Lessons</th><th className="p-3">Learners</th><th className="p-3">Status</th><th className="p-3">v</th></tr>
          </thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.course_id} onClick={() => onOpen(c.course_id)} className="cursor-pointer border-t border-stone-100 hover:bg-stone-50">
                <td className="p-3"><div className="flex items-center gap-3"><CourseCover category={c.category} size="sm" /><div><p className="font-semibold">{c.title}</p><p className="text-xs text-stone-400">{c.course_id} · {c.slug}</p></div></div></td>
                <td className="p-3">{c.language_name}</td>
                <td className="p-3"><Pill>{c.course_type.replace("_", " ")}</Pill></td>
                <td className="p-3">{c.lesson_count}</td>
                <td className="p-3">{c.enrolled_count}</td>
                <td className="p-3"><StatusPill status={c.status} /></td>
                <td className="p-3 text-stone-500">{c.version}</td>
              </tr>
            ))}
            {!list.length && <tr><td colSpan={7} className="p-6 text-center text-stone-500">No courses here.</td></tr>}
          </tbody>
        </table>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="New course">
        <CourseForm languages={langs.data?.languages ?? []} onSubmit={create} busy={busy} submitLabel="Create draft" />
        <div className="mt-3"><ErrorNote message={error} /></div>
      </Modal>
    </div>
  );
}
