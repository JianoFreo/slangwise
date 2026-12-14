import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { ArrowLeft, ArrowUp, BookX, Flag, GraduationCap, Lightbulb, RotateCcw, ThumbsUp } from "lucide-react-native";
import type { ChatMessage, ChatSession, LessonCompleteResult } from "@/interface";
import { api, errMsg } from "@/lib/axios";
import { play } from "@/lib/feedback";
import { color, font, radius, shadow } from "@/theme/tokens";
import Confetti from "@/components/Confetti";
import { Avatar } from "@/components/CourseCover";
import Mascot from "@/components/Mascot";
import SpeakButton from "@/components/SpeakButton";
import { Button, Card, CountUp, ErrorNote, Loading, Pill, Row, ScoreChip, T } from "@/components/ui";

interface FinishResult { final_score: number; passed: boolean; summary: string; status: string; lesson_result: LessonCompleteResult | null }

function UserBubble({ m }: { m: ChatMessage }) {
  const [open, setOpen] = useState(false);
  const f = m.feedback;
  return (
    <View style={{ alignItems: "flex-end", gap: 4 }}>
      <View style={[s.userBubble, m.id < 0 && { opacity: 0.7 }]}><T tone={color.white}>{m.text}</T></View>
      {f && (
        <View style={{ maxWidth: "88%", alignItems: "flex-end", gap: 4 }}>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={s.tipsBtn} hitSlop={6}>
            <ScoreChip score={f.tunog_tao_score} />
            <T variant="xs" weight="medium">{open ? "Hide tips" : "See tips"}</T>
          </Pressable>
          {open && (
            <View style={s.tips}>
              {!!f.what_sounded_natural && <Row style={{ alignItems: "flex-start" }}><ThumbsUp size={16} color={color.emerald600} /><T variant="small" tone={color.ink} style={{ flex: 1 }}><T variant="small" weight="semibold" tone={color.ink}>Natural: </T>{f.what_sounded_natural}</T></Row>}
              {!!f.what_sounded_textbook && <Row style={{ alignItems: "flex-start" }}><BookX size={16} color={color.amber600} /><T variant="small" tone={color.ink} style={{ flex: 1 }}><T variant="small" weight="semibold" tone={color.ink}>Too formal: </T>{f.what_sounded_textbook}</T></Row>}
              {!!f.better_version && <Row style={{ alignItems: "flex-start" }}><Lightbulb size={16} color={color.brand600} /><T variant="small" tone={color.ink} style={{ flex: 1 }}><T variant="small" weight="semibold" tone={color.ink}>Try: </T><T variant="small" weight="semibold" tone={color.brand700}>{f.better_version}</T></T></Row>}
            </View>
          )}
        </View>
      )}
    </View>
  );
}

/** Persona chat with per-reply feedback; boss rules for final chats. Port of frontend/src/components/chat/ChatWindow.tsx. */
export default function ChatWindow({ sessionId, onBack, onRestart, onFinished }: { sessionId: string; onBack?: () => void; onRestart?: () => void; onFinished?: () => void }) {
  const insets = useSafeAreaInsets();
  const [session, setSession] = useState<ChatSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [result, setResult] = useState<FinishResult | null>(null);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    setSession(null); setResult(null);
    api.get<{ session: ChatSession }>(`/api/learner/chat/${sessionId}`).then((r) => setSession(r.data.session)).catch((e) => setError(errMsg(e)));
  }, [sessionId]);

  if (!session) return <View style={[s.root, { paddingTop: insets.top + 16, paddingHorizontal: 16 }]}>{error ? <ErrorNote message={error} /> : <Loading />}</View>;
  const p = session.persona;
  const userTurns = session.messages.filter((m) => m.sender === "user").length;
  const boss = session.boss;
  const minTurns = boss?.min_turns ?? 1;
  const open = session.status === "open" && !result;
  const scores = session.messages.flatMap((m) => {
    const sc = m.feedback?.tunog_tao_score ?? m.tunog_tao_score;
    return typeof sc === "number" && Number.isFinite(sc) ? [sc] : [];
  });
  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;

  async function send() {
    const t = text.trim();
    if (!t || !session) return;
    setSending(true); setError(null); setText("");
    const optimistic: ChatMessage = { id: -Date.now(), sender: "user", text: t, tunog_tao_score: null, feedback: null, created_at: new Date().toISOString() };
    setSession({ ...session, messages: [...session.messages, optimistic] });
    play("send");
    try {
      const { data } = await api.post<{ user_message: ChatMessage; persona_message: ChatMessage }>(`/api/learner/chat/${sessionId}/message`, { text: t });
      setSession((cur) => cur && { ...cur, messages: [...cur.messages.filter((m) => m.id !== optimistic.id), data.user_message, data.persona_message] });
      play("receive");
    } catch (e) {
      setError(errMsg(e)); setText(t);
      setSession((cur) => cur && { ...cur, messages: cur.messages.filter((m) => m.id !== optimistic.id) });
    } finally { setSending(false); }
  }
  async function finish() {
    setFinishing(true); setError(null);
    try {
      const { data } = await api.post<FinishResult>(`/api/learner/chat/${sessionId}/finish`);
      setResult(data);
      play(session?.boss ? (data.passed ? "complete" : "fail") : "complete");
      setSession((cur) => cur && { ...cur, status: data.status as ChatSession["status"], final_score: data.final_score, summary: data.summary });
      onFinished?.();
    } catch (e) { setError(errMsg(e)); } finally { setFinishing(false); }
  }

  const finalScore = result?.final_score ?? session.final_score;
  const summary = result?.summary ?? session.summary;
  const passed = result ? result.passed : session.status === "passed";

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View style={[s.header, { paddingTop: insets.top + 8 }]}>
        {onBack && (
          <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Back" hitSlop={8} style={s.iconBtn}><ArrowLeft size={22} color={color.stone600} /></Pressable>
        )}
        <View>
          <Avatar name={p.name} size={42} />
          {open && <View style={s.online} />}
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Row gap={6}><T weight="semibold" numberOfLines={1} style={{ flexShrink: 1 }}>{p.name}</T>{boss && <Pill tone="rose">Final chat</Pill>}</Row>
          <T variant="xs" numberOfLines={1}>{sending ? "typing..." : p.scenario}</T>
        </View>
        {avg !== null && <View style={{ alignItems: "flex-end", gap: 2 }}><T variant="xs" tone={color.stone400}>Average</T><ScoreChip score={avg} /></View>}
      </View>
      {boss && open && (
        <View style={s.bossBar}>
          <Flag size={16} color={color.stone400} />
          <T variant="xs" style={{ flex: 1 }}>Reply at least {minTurns} times, then finish. Pass mark: {boss.pass_score}.</T>
          <View accessibilityLabel={`${Math.min(userTurns, minTurns)} of ${minTurns} replies`} style={{ flexDirection: "row", gap: 3 }}>
            {Array.from({ length: minTurns }, (_, i) => <View key={i} style={[s.turn, i < userTurns && { backgroundColor: color.brand500 }]} />)}
          </View>
        </View>
      )}

      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={s.messages} keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
        {session.messages.map((m) => m.sender === "persona" ? (
          <View key={m.id} style={s.personaRow}>
            <Avatar name={p.name} size={28} />
            <View style={s.personaBubble}><T>{m.text}</T></View>
            <SpeakButton text={m.text} languageCode={p.language_code} />
          </View>
        ) : <UserBubble key={m.id} m={m} />)}
        {sending && (
          <View accessibilityLabel={`${p.name} is typing`} style={s.personaRow}>
            <Avatar name={p.name} size={28} />
            <View style={[s.personaBubble, { flexDirection: "row", gap: 4, paddingVertical: 16 }]}>
              {[0, 1, 2].map((i) => <View key={i} style={s.typingDot} />)}
            </View>
          </View>
        )}
        <ErrorNote message={error} />
        {!open && (
          <Card style={[{ alignItems: "center", gap: 8, padding: 24, marginTop: 8 }, boss && (passed ? s.passCard : s.failCard)]}>
            {boss && passed && <Confetti />}
            <Mascot size={80} mood={!boss || passed ? "happy" : "sad"} />
            {finalScore !== null && <CountUp value={finalScore} variant="display" />}
            <T variant="h2" center>{boss ? (passed ? "You passed the final chat" : "So close. Try again?") : "Chat finished"}</T>
            {!!summary && <T tone={color.stone600} center>{summary}</T>}
            {result?.lesson_result && result.lesson_result.xp_earned > 0 && <T weight="semibold" tone={color.amber700}>+{result.lesson_result.xp_earned} XP</T>}
            {result?.lesson_result?.certificate && (
              <Button variant="success" icon={(ip) => <GraduationCap {...ip} />}
                onPress={() => router.push({ pathname: "/cert/[id]", params: { id: result.lesson_result!.certificate!.certificate_id } })}>
                {result.lesson_result.certificate.title}
              </Button>
            )}
            <Row wrap style={{ justifyContent: "center", paddingTop: 8 }}>
              {onRestart && <Button icon={(ip) => <RotateCcw {...ip} />} onPress={onRestart}>{boss && !passed ? "Try again" : "New chat"}</Button>}
              {onBack && <Button variant="secondary" onPress={onBack}>Back</Button>}
            </Row>
          </Card>
        )}
      </ScrollView>

      {open && (
        <View style={[s.composer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          <View style={s.inputWrap}>
            <TextInput
              accessibilityLabel="Your message" value={text} onChangeText={setText} maxLength={600} editable={!sending}
              placeholder={`Message ${p.name}...`} placeholderTextColor={color.stone400} style={s.input}
              onSubmitEditing={send} returnKeyType="send" submitBehavior="submit"
            />
            <Pressable onPress={send} disabled={!text.trim() || sending} accessibilityRole="button" accessibilityLabel="Send"
              style={[s.send, (!text.trim() || sending) && { backgroundColor: color.stone200 }]}>
              <ArrowUp size={20} color={!text.trim() || sending ? color.stone400 : color.white} />
            </Pressable>
          </View>
          <Button variant="secondary" onPress={finish} loading={finishing} disabled={userTurns < minTurns || sending}>Finish</Button>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.paper },
  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: color.stone200, backgroundColor: color.white },
  iconBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center", borderRadius: radius.sm },
  online: { position: "absolute", right: 0, bottom: 0, width: 12, height: 12, borderRadius: 6, backgroundColor: color.emerald500, borderWidth: 2, borderColor: color.white },
  bossBar: { flexDirection: "row", alignItems: "center", gap: 10, marginHorizontal: 12, marginTop: 10, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.md, backgroundColor: color.white, borderWidth: 1, borderColor: color.stone200 },
  turn: { width: 14, height: 6, borderRadius: 3, backgroundColor: color.stone200 },
  messages: { padding: 12, gap: 12, paddingBottom: 24 },
  personaRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  personaBubble: { flexShrink: 1, maxWidth: "78%", backgroundColor: color.stone100, borderRadius: radius.lg, borderBottomLeftRadius: 4, paddingHorizontal: 14, paddingVertical: 10 },
  userBubble: { maxWidth: "85%", backgroundColor: color.brand600, borderRadius: radius.lg, borderBottomRightRadius: 4, paddingHorizontal: 14, paddingVertical: 10, ...shadow.soft },
  tipsBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 2 },
  tips: { gap: 8, borderRadius: radius.lg, borderWidth: 1, borderColor: color.stone200, backgroundColor: color.white, padding: 12, ...shadow.soft },
  typingDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: color.stone400 },
  passCard: { borderColor: color.emerald200, backgroundColor: color.emerald50 },
  failCard: { borderColor: color.rose200, backgroundColor: color.rose50 },
  composer: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: color.stone200, backgroundColor: color.paper },
  inputWrap: { flex: 1, flexDirection: "row", alignItems: "center", gap: 4, borderRadius: radius.lg, borderWidth: 1, borderColor: color.stone200, backgroundColor: color.white, paddingLeft: 14, padding: 5 },
  input: { flex: 1, minHeight: 40, fontSize: 16, fontFamily: font.sans, color: color.ink },
  send: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: color.brand600, alignItems: "center", justifyContent: "center" },
});
