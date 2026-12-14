import { useLocalSearchParams } from "expo-router";
import CourseEditorPage from "@/users/admin/pages/CourseEditorPage";

export default function CourseEditorRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <CourseEditorPage courseId={id ?? ""} />;
}
