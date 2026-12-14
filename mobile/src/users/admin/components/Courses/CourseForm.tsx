import { useState } from "react";
import { View } from "react-native";
import type { Course, CourseCategory, CourseLevel, CourseType, Language } from "@/interface";
import { LEVEL_LABEL } from "@/interface";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";

export type CourseFormValue = Pick<Course, "language_code" | "title" | "description" | "course_type" | "category" | "level" | "estimated_days" | "cover_emoji" | "certificate_title"> & { slug?: string };

const TYPES: { value: CourseType; label: string }[] = [
  { value: "mini_course", label: "Mini course" }, { value: "language_track", label: "Language track" }, { value: "full_path", label: "Full path (ordered set of courses)" },
];
const CATEGORIES: CourseCategory[] = ["survival", "relationships", "modern", "culture", "work"];

export default function CourseForm({ initial, languages, onSubmit, busy, submitLabel }: {
  initial?: Partial<CourseFormValue>; languages: Language[]; onSubmit: (v: CourseFormValue) => void; busy?: boolean; submitLabel: string;
}) {
  const [v, setV] = useState<CourseFormValue>({
    language_code: "tl-taglish", title: "", description: "", course_type: "mini_course", category: "survival", level: "turista",
    estimated_days: 7, cover_emoji: "\u{1F6FA}", certificate_title: "", ...initial,
  });
  const set = <K extends keyof CourseFormValue>(k: K, val: CourseFormValue[K]) => setV({ ...v, [k]: val });
  return (
    <View style={{ gap: 14 }}>
      <Field label="Title"><Input value={v.title} onChangeText={(t) => set("title", t)} /></Field>
      <Field label="Language">
        <Select label="Language" value={v.language_code} onChange={(x) => set("language_code", x)}
          options={languages.map((l) => ({ value: l.language_code, label: `${l.name} (${l.status.replace("_", " ")})` }))} />
      </Field>
      <Field label="Type"><Select<CourseType> label="Type" value={v.course_type} onChange={(x) => set("course_type", x)} options={TYPES} /></Field>
      <Field label="Category"><Select<CourseCategory> label="Category" value={v.category} onChange={(x) => set("category", x)} options={CATEGORIES.map((c) => ({ value: c, label: c }))} /></Field>
      <Field label="Level">
        <Select<CourseLevel> label="Level" value={v.level} onChange={(x) => set("level", x)}
          options={(Object.entries(LEVEL_LABEL) as [CourseLevel, string][]).map(([k, l]) => ({ value: k, label: l }))} />
      </Field>
      <Field label="Estimated days"><Input keyboardType="number-pad" value={String(v.estimated_days)} onChangeText={(t) => set("estimated_days", Number(t.replace(/\D/g, "")) || 0)} /></Field>
      <Field label="Certificate title" hint='e.g. "Certified Tita-Approved"'><Input value={v.certificate_title ?? ""} onChangeText={(t) => set("certificate_title", t)} /></Field>
      <Field label="Description"><Textarea value={v.description ?? ""} onChangeText={(t) => set("description", t)} /></Field>
      <Button size="lg" loading={busy} disabled={!v.title.trim()}
        onPress={() => onSubmit({ ...v, certificate_title: v.certificate_title || null, description: v.description || null })}>{submitLabel}</Button>
    </View>
  );
}
