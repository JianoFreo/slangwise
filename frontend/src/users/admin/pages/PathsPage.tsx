import CourseCover from "../../../components/CourseCover";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { api, errMsg } from "../../../lib/axios";
import { useApi } from "../../../lib/useApi";
import type { Course, CourseTree } from "../../../interface";
import { Button, Card, Empty, ErrorNote, Loading, PageTitle, Select, StatusPill } from "../../../components/ui";
import DragList from "../../../components/DragList";

export default function PathsPage({ onOpen }: { onOpen: (id: string) => void }) {
  const { data, loading, error, reload } = useApi<{ courses: Course[] }>("/api/admin/courses");
  const [pathId, setPathId] = useState<string>("");
  const [ids, setIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const all = data?.courses ?? [];
  const paths = all.filter((c) => c.course_type === "full_path");
  const others = all.filter((c) => c.course_type !== "full_path" && c.status !== "archived");

  useEffect(() => { if (!pathId && paths[0]) setPathId(paths[0].course_id); }, [paths, pathId]);
  useEffect(() => {
    if (!pathId) return;
    api.get<{ course: CourseTree }>(`/api/admin/courses/${pathId}`).then((r) => setIds((r.data.course.path_courses ?? []).map((c) => c.course_id))).catch((e) => setErr(errMsg(e)));
  }, [pathId]);

  async function save() {
    setBusy(true); setErr(null); setMsg(null);
    try { await api.put(`/api/admin/courses/${pathId}/path-courses`, { course_ids: ids }); setMsg("Saved!"); reload(); }
    catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  }
  if (loading) return <Loading />;
  const byId = Object.fromEntries(all.map((c) => [c.course_id, c]));
  return (
    <div className="space-y-4">
      <PageTitle title="Full paths" subtitle="A full path is an ordered set of courses. Create one on the Courses page with type “Full path”." />
      <ErrorNote message={error} onRetry={reload} />
      {!paths.length ? <Empty title="No full paths yet">Create a course with type “Full path”, then come back here to order its courses.</Empty> : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="space-y-3">
            <Select aria-label="Path" value={pathId} onChange={(e) => setPathId(e.target.value)}>{paths.map((p) => <option key={p.course_id} value={p.course_id}>{p.cover_emoji} {p.title} ({p.status})</option>)}</Select>
            <p className="text-sm font-semibold text-stone-500">Drag to set the order learners follow.</p>
            {!ids.length ? <p className="text-sm text-stone-500">No courses in this path yet. Add some from the right.</p> : (
              <DragList items={ids} getId={(x) => x} onReorder={setIds} render={(id, h) => (
                <div className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white p-2">
                  {h}<CourseCover category={byId[id]?.category} size="sm" /><span className="flex-1 font-semibold">{byId[id]?.title ?? id}</span>
                  {byId[id] && <StatusPill status={byId[id].status} />}
                  <Button size="sm" variant="ghost" onClick={() => setIds(ids.filter((x) => x !== id))} aria-label="Remove"><X aria-hidden /></Button>
                </div>
              )} />
            )}
            <div className="flex gap-2"><Button loading={busy} onClick={save}>Save order</Button><Button variant="ghost" onClick={() => onOpen(pathId)}>Open path settings</Button></div>
            {msg && <p className="text-sm font-semibold text-emerald-600">{msg}</p>}
            <ErrorNote message={err} />
          </Card>
          <Card>
            <h2 className="mb-2 font-semibold">Available courses</h2>
            <ul className="space-y-2">
              {others.filter((c) => !ids.includes(c.course_id)).map((c) => (
                <li key={c.course_id} className="flex items-center gap-2 rounded-xl border border-stone-200 p-2">
                  <CourseCover category={c.category} size="sm" /><span className="flex-1 font-semibold">{c.title}</span><StatusPill status={c.status} />
                  <Button size="sm" variant="secondary" onClick={() => setIds([...ids, c.course_id])}>Add</Button>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </div>
  );
}
