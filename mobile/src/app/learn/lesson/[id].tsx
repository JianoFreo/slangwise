import { useLocalSearchParams } from "expo-router";
import LessonPage from "@/users/learner/pages/LessonPage";

export default function LessonPageRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <LessonPage lessonId={id ?? ""} />;
}
