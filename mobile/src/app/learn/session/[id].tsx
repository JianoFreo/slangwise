import { useLocalSearchParams } from "expo-router";
import ChatSessionPage from "@/users/learner/pages/ChatSessionPage";

export default function ChatSessionPageRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ChatSessionPage sessionId={id ?? ""} />;
}
