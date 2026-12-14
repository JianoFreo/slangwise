import { useState, type ComponentType } from "react";
import { Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { ArrowRight, Briefcase, Flame, Heart, MessagesSquare, PartyPopper, Plane, Route, SlidersHorizontal, Sprout, Target, Trophy, Users, Vote, type LucideProps } from "lucide-react-native";
import type { Course, Language, LearningGoal, StreakSummary } from "@/interface";
import { api, errMsg } from "@/lib/axios";
import { useApi } from "@/lib/useApi";
import { useSession } from "@/lib/session";
import Mascot from "@/components/Mascot";
import CourseCover from "@/components/CourseCover";
import { Button, Card, CountUp, ErrorNote, Loading, ProgressBar, Row, Screen, T } from "@/components/ui";
import { color, radius, shadow } from "@/theme/tokens";
import CourseCard from "../components/Catalog/CourseCard";
import TopBar from "../components/TopBar";
import { useLearner, type LearnerPage } from "../Learner";

const GOALS: { value: LearningGoal; label: string; Icon: ComponentType<LucideProps>; categories: string[] }[] = [
  { value: "family", label: "Family", Icon: Users, categories: ["culture", "relationships", "survival"] },
  { value: "partner", label: "Partner", Icon: Heart, categories: ["relationships", "modern"] },
  { value: "travel", label: "Travel", Icon: Plane, categories: ["survival", "culture"] },
  { value: "work", label: "Work", Icon: Briefcase, categories: ["work", "modern"] },
  { value: "roots", label: "Heritage", Icon: Sprout, categories: ["culture", "relationships"] },
  { value: "fun", label: "Just for fun", Icon: PartyPopper, categories: ["modern", "survival"] },
];

interface Enrollment { course_id: string; title: string; cover_emoji: string; category?: string; status: string; lesson_count: number; completed_count: number; next_lesson_id: string | null }

function recommend(courses: Course[], goal: LearningGoal | null, mode: "course" | "path", lang: string | null) {
  const cats = GOALS.find((g) => g.value === goal)?.categories ?? [];
  const live = courses.filter((c) => c.language_status !== "coming_soon");
  const inLang = live.filter((c) => c.language_code === lang);
  const open = inLang.length ? inLang : live;
  const pool = mode === "path" ? open.filter((c) => c.course_type === "full_path") : open.filter((c) => c.course_type !== "full_path");
  const list = (pool.length ? pool : open).slice();
  return list.sort((a, b) => {
    const ra = cats.indexOf(a.category), rb = cats.indexOf(b.category);
    return (ra < 0 ? 99 : ra) - (rb < 0 ? 99 : rb) || (a.language_code === "tl-taglish" ? -1 : 1);
  }).slice(0, 4);
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 12 }}>
      <Row><View style={s.stepNum}><T variant="xs" weight="bold" tone={color.white}>{n}</T></View><T variant="title">{title}</T></Row>
      {children}
    </View>
  );
}

function Choice({ on, onPress, disabled, children, style }: { on: boolean; onPress: () => void; disabled?: boolean; children: React.ReactNode; style?: object }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on, disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.choice, on && s.choiceOn, disabled && { opacity: 0.5 }, pressed && { transform: [{ scale: 0.98 }] }, style]}>
      {children}
    </Pressable>
  );
}

function Onboarding({ courses, onDone, initialLang }: { courses: Course[]; onDone: () => void; initialLang: string | null }) {
  const { go } = useLearner();
  const { updateStoredUser } = useSession();
  const langs = useApi<{ languages: Language[] }>("/api/public/languages");
  const [lang, setLang] = useState<string | null>(initialLang);
  const askLang = !initialLang;
  const [goal, setGoal] = useState<LearningGoal | null>(null);
  const [mode, setMode] = useState<"course" | "path" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recs = lang && goal && mode ? recommend(courses, goal, mode, lang) : [];

  async function finish(courseId?: string) {
    try {
      const { data } = await api.patch("/api/learner/profile", { learning_language: lang, learning_goal: goal, onboarded: true });
      updateStoredUser(data.user);
      onDone();
      if (courseId) go("course", { id: courseId });
    } catch (e) { setError(errMsg(e)); }
  }

  return (
    <Screen>
      <Row gap={16}>
        <Mascot size={72} mood="happy" />
        <View style={{ flex: 1, gap: 4 }}>
          <T variant="h1">Welcome to Slangwise</T>
          <T variant="small">{askLang ? "Three" : "Two"} quick questions and we’ll find your first lesson.</T>
        </View>
      </Row>
      {askLang && (
        <Step n={1} title="What language are you learning?">
          {langs.loading && <Loading rows={2} />}
          {(langs.data?.languages ?? []).map((l) => {
            const soon = l.status === "coming_soon";
            return (
              <Choice key={l.language_code} on={lang === l.language_code} disabled={soon} onPress={() => setLang(l.language_code)} style={{ flexDirection: "column", alignItems: "flex-start" }}>
                <T weight="semibold">{l.name}{soon ? <T variant="xs" weight="medium">  coming soon</T> : null}</T>
                {!!l.region && <T variant="small">{l.region}</T>}
              </Choice>
            );
          })}
        </Step>
      )}
      {lang && (
        <Step n={askLang ? 2 : 1} title="Why are you learning?">
          <View style={s.grid}>
            {GOALS.map(({ value, label, Icon }) => {
              const on = goal === value;
              return (
                <Choice key={value} on={on} onPress={() => setGoal(value)} style={s.gridItem}>
                  <View style={[s.goalIcon, on && { backgroundColor: color.brand600 }]}><Icon size={20} color={on ? color.white : color.stone600} /></View>
                  <T weight="medium" style={{ flex: 1 }}>{label}</T>
                </Choice>
              );
            })}
          </View>
        </Step>
      )}
      {lang && goal && (
        <Step n={askLang ? 3 : 2} title="How do you want to learn?">
          {([["course", Target, "One focused course", "Short and practical: handle one situation well."], ["path", Route, "A full path", "A guided sequence of courses, start to finish."]] as const).map(([v, Icon, t, d]) => {
            const on = mode === v;
            return (
              <Choice key={v} on={on} onPress={() => setMode(v)} style={{ alignItems: "flex-start" }}>
                <View style={[s.goalIcon, on && { backgroundColor: color.brand600 }]}><Icon size={20} color={on ? color.white : color.stone600} /></View>
                <View style={{ flex: 1 }}><T weight="semibold">{t}</T><T variant="small">{d}</T></View>
              </Choice>
            );
          })}
        </Step>
      )}
      {recs.length > 0 && (
        <Step n={askLang ? 4 : 3} title="Pick your first course">
          {recs.map((c) => <CourseCard key={c.course_id} course={c} onOpen={() => finish(c.course_id)} />)}
        </Step>
      )}
      <ErrorNote message={error} />
      {lang && goal && mode && <Button variant="ghost" iconRight={(p) => <ArrowRight {...p} />} onPress={() => finish()}>Skip, I’ll browse all courses</Button>}
    </Screen>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

const WEEKDAY = new Intl.DateTimeFormat("en", { weekday: "narrow", timeZone: "UTC" });
const LONG_DAY = new Intl.DateTimeFormat("en", { weekday: "long", timeZone: "UTC" });
// dates arrive as YYYY-MM-DD (Manila calendar days); read them at UTC noon so no local offset shifts the day
const dayOf = (d: string) => new Date(`${d}T12:00:00Z`);

function StreakCard({ streak }: { streak: StreakSummary }) {
  const { current, longest, today_done, at_risk, week } = streak;
  const status = today_done ? "Done for today. See you tomorrow."
    : at_risk ? "Pass a lesson today to keep it going."
    : longest > 0 ? "Pass a lesson to start a new streak."
    : "Pass a lesson to start your streak.";
  return (
    <Card style={{ flex: 1, gap: 10, padding: 16 }}>
      <Row style={{ justifyContent: "space-between" }}>
        <T variant="small" weight="medium">Streak</T>
        <Flame size={20} color={today_done ? color.orange500 : current > 0 ? color.orange300 : color.stone300} />
      </Row>
      <Row gap={4} style={{ alignItems: "baseline" }}><CountUp value={current} /><T variant="small" weight="medium" tone={color.stone400}>{current === 1 ? "day" : "days"}</T></Row>
      <View accessibilityLabel="Last 7 days" style={{ flexDirection: "row", gap: 3 }}>
        {week.map((d, i) => {
          const isToday = i === week.length - 1;
          return (
            <View key={d.date} accessibilityLabel={`${isToday ? "Today" : LONG_DAY.format(dayOf(d.date))}: ${d.active ? "practiced" : "no lesson"}`} style={{ flex: 1, alignItems: "center", gap: 4 }}>
              <View style={[s.weekBar, d.active ? { backgroundColor: color.orange400 } : isToday && at_risk ? { backgroundColor: color.orange100, borderWidth: 1, borderColor: color.orange300 } : null]} />
              <T variant="xs" weight={isToday ? "semibold" : "regular"} tone={isToday ? color.stone700 : color.stone400} style={{ fontSize: 10, lineHeight: 12 }}>{WEEKDAY.format(dayOf(d.date))}</T>
            </View>
          );
        })}
      </View>
      <T variant="xs" weight={at_risk ? "medium" : "regular"} tone={at_risk ? color.orange700 : color.stone500}>{status}</T>
      {longest > current && <T variant="xs" tone={color.stone400}>Best: {longest} {longest === 1 ? "day" : "days"}</T>}
    </Card>
  );
}

const PRACTICE: [LearnerPage, ComponentType<LucideProps>, string, string][] = [
  ["studio", SlidersHorizontal, "Translator Studio", "Rewrite any sentence in a different tone or style."],
  ["chat", MessagesSquare, "Conversation practice", "Chat with AI characters and get feedback."],
  ["tama-ba", Vote, "Which sounds right?", "Vote on the more natural phrasing."],
];

export default function HomePage() {
  const { go, profile, refreshProfile } = useLearner();
  const catalog = useApi<{ courses: Course[] }>("/api/learner/courses");
  const enr = useApi<{ enrollments: Enrollment[] }>("/api/learner/enrollments");
  if (!profile || catalog.loading || enr.loading) return <Screen><Loading /></Screen>;
  if (catalog.error) return <Screen><ErrorNote message={catalog.error} onRetry={catalog.reload} /></Screen>;
  if (!profile.user.onboarded) return <Onboarding courses={catalog.data?.courses ?? []} onDone={refreshProfile} initialLang={profile.user.learning_language ?? null} />;

  const active = (enr.data?.enrollments ?? []).filter((e) => e.status === "active" && e.lesson_count > 0);
  const [lead, ...rest] = active;
  const catOf = (id: string) => catalog.data?.courses.find((c) => c.course_id === id)?.category;
  const { level, streak } = profile;
  const refresh = () => { catalog.refresh(); enr.refresh(); refreshProfile(); };

  return (
    <Screen refreshControl={<RefreshControl refreshing={catalog.refreshing || enr.refreshing} onRefresh={refresh} tintColor={color.brand600} />}>
      <TopBar />
      <View>
        <T variant="small" weight="medium">{greeting()}</T>
        <T variant="h1">{profile.user.display_name ?? profile.user.username}</T>
      </View>

      {lead ? (
        <Pressable accessibilityRole="button" onPress={() => go("course", { id: lead.course_id })} style={({ pressed }) => [s.lead, pressed && { transform: [{ scale: 0.99 }] }]}>
          <View style={s.glow} />
          <T variant="small" weight="medium" tone="rgba(255,255,255,0.6)">Continue where you left off</T>
          <Row gap={14} style={{ marginTop: 14 }}>
            <CourseCover category={catOf(lead.course_id)} size="lg" />
            <T variant="h2" tone={color.white} style={{ flex: 1 }}>{lead.title}</T>
          </Row>
          <Row gap={16} style={{ marginTop: 24, alignItems: "flex-end" }}>
            <View style={{ flex: 1, gap: 8 }}>
              <Row style={{ justifyContent: "space-between" }}>
                <T variant="small" tone="rgba(255,255,255,0.7)">{lead.completed_count} of {lead.lesson_count} lessons</T>
                <T variant="small" tone="rgba(255,255,255,0.7)">{Math.round((lead.completed_count / lead.lesson_count) * 100)}%</T>
              </Row>
              <View style={s.leadBar}><View style={[s.leadFill, { width: `${(lead.completed_count / lead.lesson_count) * 100}%` }]} /></View>
            </View>
            <View style={s.leadGo}><ArrowRight size={20} color={color.ink} /></View>
          </Row>
        </Pressable>
      ) : (
        <View style={[s.lead, { gap: 16 }]}>
          <View style={{ gap: 6 }}>
            <T variant="small" weight="medium" tone="rgba(255,255,255,0.6)">Nothing in progress</T>
            <T variant="h2" tone={color.white}>Start your first course</T>
          </View>
          <Button variant="secondary" iconRight={(p) => <ArrowRight {...p} />} onPress={() => go("courses")} style={{ alignSelf: "flex-start" }}>Browse courses</Button>
        </View>
      )}

      <Row gap={12} style={{ alignItems: "stretch" }}>
        <StreakCard streak={streak} />
        <Card style={{ flex: 1, gap: 10, padding: 16 }}>
          <Row style={{ justifyContent: "space-between" }}>
            <T variant="small" weight="medium" numberOfLines={1} style={{ flex: 1 }}>{level.name}</T>
            <Trophy size={20} color={color.amber500} />
          </Row>
          <Row gap={4} style={{ alignItems: "baseline" }}><CountUp value={profile.user.xp} /><T variant="small" weight="medium" tone={color.stone400}>XP</T></Row>
          <ProgressBar value={level.progress} tone="brand" height={6} style={{ flex: 0 }} />
          <T variant="xs">{level.next_level ? `${level.xp_to_next} XP to ${level.next_level}` : "Max level reached"}</T>
        </Card>
      </Row>

      {rest.length > 0 && (
        <View style={{ gap: 12 }}>
          <T variant="h3">Also in progress</T>
          {rest.map((e) => (
            <Card key={e.course_id} onPress={() => go("course", { id: e.course_id })} style={{ flexDirection: "row", alignItems: "center", gap: 14, padding: 14 }}>
              <CourseCover category={catOf(e.course_id)} />
              <View style={{ flex: 1, gap: 6 }}>
                <T weight="semibold" numberOfLines={1}>{e.title}</T>
                <ProgressBar value={e.completed_count / e.lesson_count} height={6} style={{ flex: 0 }} />
                <T variant="xs">{e.completed_count}/{e.lesson_count} lessons</T>
              </View>
              <ArrowRight size={20} color={color.stone300} />
            </Card>
          ))}
        </View>
      )}

      <View style={{ gap: 12 }}>
        <T variant="h3">Practice</T>
        {PRACTICE.map(([p, Icon, t, d]) => (
          <Card key={p} onPress={() => go(p)} style={{ flexDirection: "row", alignItems: "flex-start", gap: 12, padding: 16 }}>
            <View style={s.practiceIcon}><Icon size={20} color={color.brand700} /></View>
            <View style={{ flex: 1 }}><T weight="semibold">{t}</T><T variant="small">{d}</T></View>
          </Card>
        ))}
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  stepNum: { width: 24, height: 24, borderRadius: 12, backgroundColor: color.ink, alignItems: "center", justifyContent: "center" },
  choice: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60, borderRadius: radius.lg, borderWidth: 1, borderColor: color.stone200, backgroundColor: color.white, padding: 14 },
  choiceOn: { borderColor: color.brand500, borderWidth: 2, backgroundColor: color.brand50 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  gridItem: { flexBasis: "47%", flexGrow: 1 },
  goalIcon: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: color.stone100, alignItems: "center", justifyContent: "center" },
  weekBar: { alignSelf: "stretch", height: 6, borderRadius: 3, backgroundColor: color.stone200 },
  lead: { borderRadius: radius.xxl, backgroundColor: color.ink, padding: 22, overflow: "hidden", ...shadow.lift },
  glow: { position: "absolute", top: -90, right: -90, width: 240, height: 240, borderRadius: 120, backgroundColor: "rgba(101,71,233,0.45)" },
  leadBar: { height: 8, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.1)", overflow: "hidden" },
  leadFill: { height: "100%", borderRadius: 4, backgroundColor: color.brand400 },
  leadGo: { width: 48, height: 48, borderRadius: 24, backgroundColor: color.white, alignItems: "center", justifyContent: "center" },
  practiceIcon: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: color.brand50, alignItems: "center", justifyContent: "center" },
});
