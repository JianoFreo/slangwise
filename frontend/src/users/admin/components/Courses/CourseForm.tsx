import { useState } from "react";
import type { Course, Language } from "../../../../interface";
import { LEVEL_LABEL } from "../../../../interface";
import { Button, Field, Input, Select, Textarea } from "../../../../components/ui";

export type CourseFormValue = Pick<Course, "language_code" | "title" | "description" | "course_type" | "category" | "level" | "estimated_days" | "cover_emoji" | "certificate_title"> & { slug?: string };

export default function CourseForm({ initial, languages, onSubmit, busy, submitLabel }: {
  initial?: Partial<CourseFormValue>; languages: Language[]; onSubmit: (v: CourseFormValue) => void; busy?: boolean; submitLabel: string;
}) {
  const [v, setV] = useState<CourseFormValue>({
    language_code: "tl-taglish", title: "", description: "", course_type: "mini_course", category: "survival", level: "turista",
    estimated_days: 7, cover_emoji: "🛺", certificate_title: "", ...initial,
  });
  const set = <K extends keyof CourseFormValue>(k: K, val: CourseFormValue[K]) => setV({ ...v, [k]: val });
  return (
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); onSubmit({ ...v, certificate_title: v.certificate_title || null, description: v.description || null }); }}>
      <div className="sm:col-span-2"><Field label="Title"><Input required value={v.title} onChange={(e) => set("title", e.target.value)} /></Field></div>
      <Field label="Language">
        <Select value={v.language_code} onChange={(e) => set("language_code", e.target.value)}>
          {languages.map((l) => <option key={l.language_code} value={l.language_code}>{l.name} ({l.status.replace("_", " ")})</option>)}
        </Select>
      </Field>
      <Field label="Type">
        <Select value={v.course_type} onChange={(e) => set("course_type", e.target.value as CourseFormValue["course_type"])}>
          <option value="mini_course">Mini course</option><option value="language_track">Language track</option><option value="full_path">Full path (ordered set of courses)</option>
        </Select>
      </Field>
      <Field label="Category">
        <Select value={v.category} onChange={(e) => set("category", e.target.value as CourseFormValue["category"])}>
          {["survival", "relationships", "modern", "culture", "work"].map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
      </Field>
      <Field label="Level">
        <Select value={v.level} onChange={(e) => set("level", e.target.value as CourseFormValue["level"])}>
          {Object.entries(LEVEL_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </Select>
      </Field>
      <Field label="Estimated days"><Input type="number" min={1} max={365} value={v.estimated_days} onChange={(e) => set("estimated_days", Number(e.target.value))} /></Field>
      <Field label="Cover emoji"><Input value={v.cover_emoji} maxLength={16} onChange={(e) => set("cover_emoji", e.target.value)} /></Field>
      <div className="sm:col-span-2"><Field label="Certificate title" hint='e.g. "Certified Tita-Approved 🏅"'><Input value={v.certificate_title ?? ""} onChange={(e) => set("certificate_title", e.target.value)} /></Field></div>
      <div className="sm:col-span-2"><Field label="Description"><Textarea value={v.description ?? ""} onChange={(e) => set("description", e.target.value)} /></Field></div>
      <div className="sm:col-span-2"><Button type="submit" loading={busy} className="w-full">{submitLabel}</Button></div>
    </form>
  );
}
