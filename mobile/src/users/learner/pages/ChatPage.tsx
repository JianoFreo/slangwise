import { useState } from "react";
import { Pressable, RefreshControl, View } from "react-native";
import { ChevronRight, MessageCircle } from "lucide-react-native";
import type { ChatSession, Persona } from "@/interface";
import { api, errMsg } from "@/lib/axios";
import { useApi } from "@/lib/useApi";
import { Avatar } from "@/components/CourseCover";
import { Button, Card, ErrorNote, Loading, PageTitle, Pill, Row, ScoreChip, Screen, StatusPill, T } from "@/components/ui";
import { color, radius, shadow } from "@/theme/tokens";
import { useLearner } from "../Learner";

type PersonaRow = Persona & { language_name: string };
type SessionRow = Pick<ChatSession, "session_id" | "status" | "final_score" | "lesson_id" | "persona"> & { user_turns: number; updated_at: string };

/** Pick a character or reopen a recent chat. Port of the list half of frontend/src/users/learner/pages/ChatPage.tsx. */
export default function ChatPage() {
  const { go, profile } = useLearner();
  const personas = useApi<{ personas: PersonaRow[] }>("/api/learner/personas");
  const sessions = useApi<{ sessions: SessionRow[] }>("/api/learner/chat/sessions");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function start(personaId: string) {
    setBusy(personaId); setError(null);
    try {
      const { data } = await api.post<{ session_id: string }>("/api/learner/chat/sessions", { persona_id: personaId });
      go("chat", { id: data.session_id });
      sessions.refresh();
    } catch (e) { setError(errMsg(e)); } finally { setBusy(null); }
  }

  const all = personas.data?.personas ?? [];
  const mine = profile?.user.learning_language;
  const own = all.filter((p) => p.language_code === mine);
  const groups = [
    { title: own.length ? `In ${own[0].language_name}` : "Characters", list: own.length ? own : all },
    { title: "Other languages", list: own.length ? all.filter((p) => p.language_code !== mine) : [] },
  ];

  return (
    <Screen refreshControl={<RefreshControl refreshing={personas.refreshing || sessions.refreshing} onRefresh={() => { personas.refresh(); sessions.refresh(); }} tintColor={color.brand600} />}>
      <PageTitle title="Chat practice" subtitle="Practice real conversations. Every reply gets a score and tips." />
      <ErrorNote message={personas.error ?? sessions.error ?? error} onRetry={personas.error || sessions.error ? () => { personas.reload(); sessions.reload(); } : undefined} />
      {(personas.loading || sessions.loading) ? <Loading /> : (
        <>
          {groups.map((g) => g.list.length > 0 && (
            <View key={g.title} style={{ gap: 12 }}>
              {groups[1].list.length > 0 && <T variant="h3">{g.title}</T>}
              {g.list.map((p) => (
                <Card key={p.persona_id} style={{ gap: 12 }}>
                  <Row gap={12}>
                    <Avatar name={p.name} size={48} />
                    <View style={{ flex: 1, gap: 4 }}>
                      <T variant="title">{p.name}</T>
                      <Row gap={4}><Pill tone="brand">{p.language_name}</Pill><Pill>{p.register}</Pill></Row>
                    </View>
                  </Row>
                  <T variant="small">{p.scenario}</T>
                  {!!p.opening_line && (
                    <View style={{ alignSelf: "flex-start", borderRadius: radius.lg, borderBottomLeftRadius: 4, backgroundColor: color.stone100, paddingHorizontal: 14, paddingVertical: 8 }}>
                      <T variant="small" tone={color.stone700}>{p.opening_line}</T>
                    </View>
                  )}
                  <Button variant="secondary" loading={busy === p.persona_id} icon={(ip) => <MessageCircle {...ip} />} onPress={() => start(p.persona_id)}>
                    {`Chat with ${p.name.split(" ")[0]}`}
                  </Button>
                </Card>
              ))}
            </View>
          ))}
          {(sessions.data?.sessions.length ?? 0) > 0 && (
            <View style={{ gap: 12 }}>
              <T variant="h3">Recent chats</T>
              <View style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: color.stone200, backgroundColor: color.white, overflow: "hidden", ...shadow.soft }}>
                {sessions.data!.sessions.map((s, i) => (
                  <Pressable key={s.session_id} accessibilityRole="button" onPress={() => go("chat", { id: s.session_id })}
                    style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 10, padding: 14, minHeight: 60 }, i > 0 && { borderTopWidth: 1, borderTopColor: color.stone100 }, pressed && { backgroundColor: color.stone50 }]}>
                    <Avatar name={s.persona.name} size={36} />
                    <View style={{ flex: 1 }}>
                      <T weight="medium" numberOfLines={1}>{s.persona.name}{s.lesson_id ? " (final chat)" : ""}</T>
                      <T variant="xs">{s.user_turns} replies</T>
                    </View>
                    {s.final_score !== null && <ScoreChip score={s.final_score} />}
                    <StatusPill status={s.status} />
                    <ChevronRight size={16} color={color.stone300} />
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        </>
      )}
    </Screen>
  );
}
