import { useState } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { ArrowRight, Award, Flame, GraduationCap, Heart, ListChecks, MessagesSquare, RotateCcw, Sparkles, Swords, Target, X } from "lucide-react-native";
import type { AttemptResult, Exercise, LessonCompleteResult, Persona } from "@/interface";
import { api, errMsg } from "@/lib/axios";
import { useApi } from "@/lib/useApi";
import { play } from "@/lib/feedback";
import BackButton from "@/components/BackButton";
import Confetti from "@/components/Confetti";
import { Avatar } from "@/components/CourseCover";
import Mascot from "@/components/Mascot";
import ExerciseView from "@/components/exercise/ExerciseView";
import { Button, Card, CountUp, ErrorNote, Loading, Pill, ProgressBar, Row, Screen, T } from "@/components/ui";
import { color, radius } from "@/theme/tokens";
import Md from "../components/Lesson/Md";
import SuggestButton from "../components/Lesson/SuggestButton";
import { useLearner } from "../Learner";

interface LessonData {
  lesson_id: string; title: string; intro_md: string | null; xp_reward: number; is_boss: boolean;
  boss_pass_score: number; boss_min_turns: number; course_id: string; course_title: string; unit_title: string; language_code: string;
  persona: (Pick<Persona, "persona_id" | "name" | "avatar_emoji" | "scenario" | "opening_line">) | null;
  exercises: Exercise[];
}

const HEARTS = 5;

/** Intro, exercise player and results. Port of frontend/src/users/learner/pages/LessonPage.tsx. */
export default function LessonPage({ lessonId }: { lessonId: string }) {
  const { go, refreshProfile } = useLearner();
  const { data, error, loading, reload } = useApi<{ lesson: LessonData }>(`/api/learner/lessons/${lessonId}`, [lessonId]);
  const [started, setStarted] = useState(false);
  const [idx, setIdx] = useState(0);
  const [results, setResults] = useState<Record<string, AttemptResult & { attempt_id: string }>>({});
  const [submitting, setSubmitting] = useState(false);
  const [hearts, setHearts] = useState(HEARTS);
  const [final, setFinal] = useState<LessonCompleteResult | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [bossLoading, setBossLoading] = useState(false);

  if (loading) return <Screen><Loading /></Screen>;
  if (error || !data) return <Screen><BackButton label="Back" /><ErrorNote message={error ?? "Not found"} onRetry={reload} /></Screen>;
  const lesson = data.lesson;
  const exercises = lesson.exercises;
  const current = exercises[idx];
  const result = current ? results[current.exercise_id] : undefined;
  const backToCourse = () => (router.canGoBack() ? router.back() : go("course", { id: lesson.course_id }));

  async function startBoss() {
    setBossLoading(true); setActionError(null);
    try {
      const { data: s } = await api.post<{ session_id: string }>("/api/learner/chat/sessions", { lesson_id: lesson.lesson_id });
      router.replace({ pathname: "/learn/session/[id]", params: { id: s.session_id } });
    } catch (e) { setActionError(errMsg(e)); } finally { setBossLoading(false); }
  }

  async function submit(answer: string) {
    setSubmitting(true); setActionError(null);
    try {
      const { data: r } = await api.post<AttemptResult & { attempt_id: string }>(`/api/learner/exercises/${current.exercise_id}/attempt`, { answer });
      setResults((p) => ({ ...p, [current.exercise_id]: r }));
      play(r.is_correct ? "correct" : "wrong");
      if (!r.is_correct) setHearts((h) => Math.max(0, h - 1));
    } catch (e) { setActionError(errMsg(e)); } finally { setSubmitting(false); }
  }

  async function next() {
    if (idx < exercises.length - 1) { setIdx(idx + 1); return; }
    setSubmitting(true); setActionError(null);
    try {
      const { data: r } = await api.post<LessonCompleteResult>(`/api/learner/lessons/${lesson.lesson_id}/complete`, {
        attempt_ids: Object.values(results).map((x) => x.attempt_id),
      });
      setFinal(r);
      play(r.passed ? "complete" : "fail");
      refreshProfile();
    } catch (e) { setActionError(errMsg(e)); } finally { setSubmitting(false); }
  }

  function retry() { setResults({}); setIdx(0); setHearts(HEARTS); setFinal(null); reload(); }

  // ---------- results screen ----------
  if (final) {
    const STATS = [
      { Icon: Target, tint: color.brand600, value: final.score, suffix: "%", label: "Score" },
      { Icon: Sparkles, tint: color.amber500, value: final.xp_earned, prefix: "+", label: "XP" },
      { Icon: Flame, tint: color.orange500, value: final.streak_days, label: final.streak_extended ? "Streak extended" : "Day streak" },
    ];
    return (
      <View style={{ flex: 1 }}>
        <Screen contentStyle={{ alignItems: "stretch" }}>
          <View style={{ alignItems: "center", gap: 8, marginTop: 16 }}>
            <Mascot size={112} mood={final.passed ? "happy" : "sad"} />
            <T variant="display" center>{final.passed ? "Lesson complete" : "Almost there"}</T>
            <T tone={color.stone500} center>{final.passed ? "Nice work. Keep the momentum going." : "You need 60% to pass. Give it another go."}</T>
          </View>
          <Row gap={10}>
            {STATS.map(({ Icon, tint, value, suffix, prefix, label }) => (
              <Card key={label} style={{ flex: 1, alignItems: "center", gap: 6, padding: 14 }}>
                <Icon size={20} color={tint} />
                <Row gap={0}>{prefix && <T variant="h1">{prefix}</T>}<CountUp value={value} suffix={suffix} /></Row>
                <T variant="xs" weight={label === "Streak extended" ? "medium" : "regular"} tone={label === "Streak extended" ? color.orange700 : color.stone500} center>{label}</T>
              </Card>
            ))}
          </Row>
          {final.new_badges.length > 0 && (
            <Card style={{ gap: 12, alignItems: "center" }}>
              <T variant="small" weight="medium">New badge{final.new_badges.length > 1 ? "s" : ""} unlocked</T>
              <Row wrap style={{ justifyContent: "center" }}>
                {final.new_badges.map((b) => (
                  <View key={b.badge_code} style={{ flexDirection: "row", alignItems: "center", gap: 8, borderRadius: radius.full, backgroundColor: color.amber50, borderWidth: 1, borderColor: color.amber200, paddingVertical: 6, paddingLeft: 6, paddingRight: 14 }}>
                    <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: color.amber400, alignItems: "center", justifyContent: "center" }}><Award size={16} color={color.white} /></View>
                    <T weight="semibold">{b.name}</T>
                  </View>
                ))}
              </Row>
            </Card>
          )}
          {final.certificate && (
            <Card style={{ alignItems: "center", gap: 10, backgroundColor: color.emerald50, borderColor: color.emerald200 }}>
              <GraduationCap size={32} color={color.emerald600} />
              <T variant="h3" center>{final.certificate.title}</T>
              <Button variant="success" onPress={() => router.push({ pathname: "/cert/[id]", params: { id: final.certificate!.certificate_id } })}>View certificate</Button>
            </Card>
          )}
          <View style={{ gap: 10 }}>
            {!final.passed && <Button size="lg" icon={(p) => <RotateCcw {...p} />} onPress={retry}>Try again</Button>}
            <Button size="lg" variant={final.passed ? "primary" : "secondary"} onPress={backToCourse}>Back to course</Button>
          </View>
        </Screen>
        {final.passed && <Confetti />}
      </View>
    );
  }

  // ---------- intro / boss screen ----------
  if (!started || lesson.is_boss) {
    return (
      <Screen>
        <BackButton label={lesson.course_title} />
        <Card style={{ gap: 14 }}>
          <T variant="xs" weight="semibold" tone={color.brand600} style={{ textTransform: "uppercase", letterSpacing: 0.6 }}>{lesson.unit_title}</T>
          <T variant="h1">{lesson.title}</T>
          {lesson.is_boss && lesson.persona && (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 14, borderRadius: radius.lg, backgroundColor: color.stone50, borderWidth: 1, borderColor: color.stone200, padding: 14 }}>
              <Avatar name={lesson.persona.name} size={52} />
              <View style={{ flex: 1 }}><T weight="semibold">Chat with {lesson.persona.name}</T><T variant="small">{lesson.persona.scenario}</T></View>
            </View>
          )}
          {!!lesson.intro_md && <Md text={lesson.intro_md} />}
          <Row wrap gap={6}>
            {lesson.is_boss
              ? <><Pill icon={(p) => <MessagesSquare {...p} />}>{`${lesson.boss_min_turns}+ replies`}</Pill><Pill icon={(p) => <Target {...p} />}>{`Pass at ${lesson.boss_pass_score}`}</Pill></>
              : <Pill icon={(p) => <ListChecks {...p} />}>{`${exercises.length} exercises`}</Pill>}
            <Pill tone="amber" icon={(p) => <Sparkles {...p} />}>{`+${lesson.xp_reward} XP`}</Pill>
          </Row>
          {lesson.is_boss
            ? <Button size="lg" loading={bossLoading} icon={(p) => <Swords {...p} />} onPress={startBoss}>Start the conversation</Button>
            : <Button size="lg" disabled={!exercises.length} iconRight={(p) => <ArrowRight {...p} />} onPress={() => setStarted(true)}>Start lesson</Button>}
          <ErrorNote message={actionError} />
        </Card>
      </Screen>
    );
  }

  // ---------- player ----------
  return (
    <Screen>
      <Row gap={12}>
        <Pressable onPress={backToCourse} accessibilityRole="button" accessibilityLabel="Quit lesson" hitSlop={8} style={{ width: 36, height: 36, alignItems: "center", justifyContent: "center" }}>
          <X size={22} color={color.stone400} />
        </Pressable>
        <ProgressBar value={(idx + (result ? 1 : 0)) / exercises.length} tone="brand" height={12} />
        <Row gap={4} style={{ minWidth: 36 }}>
          <Heart size={20} color={color.rose500} fill={color.rose500} />
          <T weight="semibold" tone={color.rose500} accessibilityLabel={`${hearts} hearts left`}>{hearts}</T>
        </Row>
      </Row>
      <T variant="xs" weight="medium" tone={color.stone400}>Question {idx + 1} of {exercises.length}</T>
      <Card key={current.exercise_id}>
        <ExerciseView exercise={current} onSubmit={submit} result={result ?? null} submitting={submitting} languageCode={lesson.language_code} />
      </Card>
      <ErrorNote message={actionError} />
      {result && (
        <View style={{ gap: 8 }}>
          <Button size="lg" variant={result.is_correct ? "success" : "primary"} loading={submitting} iconRight={(p) => <ArrowRight {...p} />} onPress={next}>
            {idx < exercises.length - 1 ? "Continue" : "Finish"}
          </Button>
          <SuggestButton languageCode={lesson.language_code} context={`Lesson "${lesson.title}": ${current.prompt}`} original={result.totoo ?? result.correct_answer ?? ""} />
        </View>
      )}
      {hearts === 0 && !result && <T variant="small" center>Out of hearts, but keep going. Hearts are just for fun.</T>}
    </Screen>
  );
}
