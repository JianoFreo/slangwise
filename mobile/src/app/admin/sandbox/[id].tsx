import { useLocalSearchParams } from "expo-router";
import SandboxChatPage from "@/users/admin/pages/SandboxChatPage";

export default function SandboxChatRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <SandboxChatPage sessionId={id ?? ""} />;
}
