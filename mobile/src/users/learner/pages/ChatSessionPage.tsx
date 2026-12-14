import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import type { ChatSession } from "@/interface";
import { api, errMsg } from "@/lib/axios";
import { useApi } from "@/lib/useApi";
import ChatWindow from "@/components/chat/ChatWindow";
import { ErrorNote } from "@/components/ui";
import { useLearner } from "../Learner";

/** One open chat (or final chat). The session half of frontend/src/users/learner/pages/ChatPage.tsx. */
export default function ChatSessionPage({ sessionId }: { sessionId: string }) {
  const { go, refreshProfile } = useLearner();
  const s = useApi<{ session: ChatSession }>(`/api/learner/chat/${sessionId}`, [sessionId]);
  const sess = s.data?.session;
  const [error, setError] = useState<string | null>(null);

  async function restart() {
    if (!sess) return;
    setError(null);
    try {
      const body = sess.lesson_id ? { lesson_id: sess.lesson_id } : { persona_id: sess.persona_id };
      const { data } = await api.post<{ session_id: string }>("/api/learner/chat/sessions", body);
      router.replace({ pathname: "/learn/session/[id]", params: { id: data.session_id } });
    } catch (e) { setError(errMsg(e)); }
  }
  function back() {
    refreshProfile();
    if (router.canGoBack()) router.back();
    else if (sess?.boss) go("course", { id: sess.boss.course_id });
    else go("chat");
  }

  return (
    <View style={{ flex: 1 }}>
      {error && <View style={{ padding: 12 }}><ErrorNote message={error} /></View>}
      <ChatWindow key={sessionId} sessionId={sessionId} onBack={back} onRestart={sess ? restart : undefined} onFinished={refreshProfile} />
    </View>
  );
}
