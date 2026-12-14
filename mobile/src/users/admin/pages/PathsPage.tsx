import { useEffect, useState } from "react";
import { View } from "react-native";
import { X } from "lucide-react-native";
import type { Course, CourseTree } from "@/interface";
import { api, errMsg } from "@/lib/axios";
import { useApi } from "@/lib/useApi";
import BackButton from "@/components/BackButton";
import CourseCover from "@/components/CourseCover";
import ReorderList from "@/components/ReorderList";
import { Button, Card, Empty, ErrorNote, Loading, PageTitle, Row, Screen, Select, StatusPill, T } from "@/components/ui";
import { color, radius } from "@/theme/tokens";
import { go } from "../Admin";

export default function PathsPage() {
  const { data, loading, error, reload } = useApi<{ courses: Course[] }>("/api/admin/courses");
  const [picked, setPicked] = useState<string>("");
  const [ids, setIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const all = data?.courses ?? [];
  const paths = all.filter((c) => c.course_type === "full_path");
  const others = all.filter((c) => c.course_type !== "full_path" && c.status !== "archived");

  const pathId = picked || paths[0]?.course_id || "";
  useEffect(() => {
    if (!pathId) return;
    api.get<{ course: CourseTree }>(`/api/admin/courses/${pathId}`).then((r) => setIds((r.data.course.path_courses ?? []).map((c) => c.course_id))).catch((e) => setErr(errMsg(e)));
  }, [pathId]);

  async function save() {
    setBusy(true); setErr(null); setMsg(null);
    try { await api.put(`/api/admin/courses/${pathId}/path-courses`, { course_ids: ids }); setMsg("Saved!"); reload(); }
    catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  }
  const byId = Object.fromEntries(all.map((c) => [c.course_id, c]));
  const box = { flexDirection: "row" as const, alignItems: "center" as const, gap: 8, borderRadius: radius.md, borderWidth: 1, borderColor: color.stone200, backgroundColor: color.white, padding: 8 };
  return (
    <Screen>
      <BackButton label="More" />
      <PageTitle title="Full paths" subtitle="A full path is an ordered set of courses. Create one on the Courses tab with type “Full path”." />
      <ErrorNote message={error} onRetry={reload} />
      {loading ? <Loading /> : !paths.length ? <Empty title="No full paths yet">Create a course with type “Full path”, then come back here to order its courses.</Empty> : (
        <>
          <Card style={{ gap: 12 }}>
            <Select label="Path" value={pathId} onChange={setPicked} options={paths.map((p) => ({ value: p.course_id, label: `${p.title} (${p.status})` }))} />
            <T variant="small" weight="semibold">Use the arrows to set the order learners follow.</T>
            {!ids.length ? <T variant="small">No courses in this path yet. Add some below.</T> : (
              <ReorderList items={ids} getId={(x) => x} onReorder={setIds} render={(id, h) => (
                <View style={box}>
                  {h}<CourseCover category={byId[id]?.category} size="sm" />
                  <T variant="small" weight="semibold" tone={color.ink} style={{ flex: 1 }}>{byId[id]?.title ?? id}</T>
                  {byId[id] && <StatusPill status={byId[id].status} />}
                  <Button size="sm" variant="ghost" accessibilityLabel="Remove" icon={(p) => <X {...p} />} onPress={() => setIds(ids.filter((x) => x !== id))} />
                </View>
              )} />
            )}
            <Row wrap><Button loading={busy} onPress={save}>Save order</Button><Button variant="ghost" onPress={() => go("course", { id: pathId })}>Open path settings</Button></Row>
            {msg && <T variant="small" weight="semibold" tone={color.emerald600}>{msg}</T>}
            <ErrorNote message={err} />
          </Card>
          <Card style={{ gap: 8 }}>
            <T weight="semibold">Available courses</T>
            {others.filter((c) => !ids.includes(c.course_id)).map((c) => (
              <View key={c.course_id} style={box}>
                <CourseCover category={c.category} size="sm" />
                <T variant="small" weight="semibold" tone={color.ink} style={{ flex: 1 }}>{c.title}</T>
                <StatusPill status={c.status} />
                <Button size="sm" variant="secondary" onPress={() => setIds([...ids, c.course_id])}>Add</Button>
              </View>
            ))}
          </Card>
        </>
      )}
    </Screen>
  );
}
