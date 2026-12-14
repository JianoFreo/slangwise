import { StyleSheet, View } from "react-native";
import { ArrowUpRight, BookOpen, Clock, GraduationCap } from "lucide-react-native";
import type { Course } from "@/interface";
import { LEVEL_LABEL } from "@/interface";
import CourseCover, { categoryLabel } from "@/components/CourseCover";
import { Card, Pill, ProgressBar, Row, T } from "@/components/ui";
import { color } from "@/theme/tokens";

/** Port of frontend/src/users/learner/components/Catalog/CourseCard.tsx. */
export default function CourseCard({ course, onOpen }: { course: Course; onOpen: () => void }) {
  const soon = course.language_status === "coming_soon";
  const total = course.lesson_count ?? 0;
  const done = course.completed_count ?? 0;
  return (
    <Card onPress={soon ? undefined : onOpen} style={[{ gap: 14 }, soon && { opacity: 0.6 }]}>
      <Row style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
        <CourseCover category={course.category} />
        {!soon && <ArrowUpRight size={20} color={color.stone300} />}
      </Row>
      <View style={{ gap: 4 }}>
        <T variant="title">{course.title}</T>
        {!!course.description && <T variant="small" numberOfLines={2}>{course.description}</T>}
      </View>
      <Row wrap gap={6}>
        <Pill tone="brand">{course.language_name ?? course.language_code}</Pill>
        <Pill>{categoryLabel(course.category)}</Pill>
        <Pill>{LEVEL_LABEL[course.level]}</Pill>
        {course.course_type === "full_path" && <Pill>Full path</Pill>}
        {soon && <Pill tone="amber">Coming soon</Pill>}
        {course.language_status === "beta" && <Pill tone="amber">Beta</Pill>}
        {course.enrollment_status === "completed" && <Pill tone="emerald" icon={(p) => <GraduationCap {...p} />}>Completed</Pill>}
      </Row>
      <View style={s.foot}>
        <Row gap={4}><Clock size={14} color={color.stone500} /><T variant="xs" weight="medium">~{course.estimated_days} {course.estimated_days === 1 ? "day" : "days"}</T></Row>
        <Row gap={4}><BookOpen size={14} color={color.stone500} /><T variant="xs" weight="medium">{total} {total === 1 ? "lesson" : "lessons"}</T></Row>
        {course.enrolled && total > 0 && (
          <Row style={{ marginLeft: "auto", width: 100 }}><ProgressBar value={done / total} height={6} /><T variant="xs" weight="medium">{done}/{total}</T></Row>
        )}
      </View>
    </Card>
  );
}

const s = StyleSheet.create({
  foot: { flexDirection: "row", alignItems: "center", gap: 16, borderTopWidth: 1, borderTopColor: color.stone100, paddingTop: 12 },
});
