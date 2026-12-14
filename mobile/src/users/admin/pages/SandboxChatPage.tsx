import { router } from "expo-router";
import ChatWindow from "@/components/chat/ChatWindow";

/** Persona test chat (sandbox, not shown to learners): the web PersonasPage modal, as a full screen. */
export default function SandboxChatPage({ sessionId }: { sessionId: string }) {
  return <ChatWindow key={sessionId} sessionId={sessionId} onBack={() => router.back()} />;
}
