import { useLocalSearchParams } from "expo-router";
import CoursePage from "@/users/learner/pages/CoursePage";

export default function CoursePageRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <CoursePage courseId={id ?? ""} />;
}
