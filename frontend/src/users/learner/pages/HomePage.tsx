import { useState, type ReactNode } from "react";
import { ArrowRight, Briefcase, Flame, Heart, MessagesSquare, PartyPopper, Plane, Route, Sprout, Target, Trophy, Users, Vote, SlidersHorizontal } from "lucide-react";
import { api, errMsg } from "../../../lib/axios";
import { useApi } from "../../../lib/useApi";
import { updateStoredUser } from "../../../lib/session";
import type { Course, Language, LearningGoal, StreakSummary } from "../../../interface";
import { Button, Card, CountUp, ErrorNote, Loading, ProgressBar, cx } from "../../../components/ui";
import Mascot from "../../../components/Mascot";
import CourseCover from "../../../components/CourseCover";
import CourseCard from "../components/Catalog/CourseCard";
import { useLearner } from "../Learner";

const GOALS: { value: LearningGoal; label: string; icon: ReactNode; categories: string[] }[] = [
  { value: "family", label: "Family", icon: <Users />, categories: ["culture", "relationships", "survival"] },
  { value: "partner", label: "Partner", icon: <Heart />, categories: ["relationships", "modern"] },
  { value: "travel", label: "Travel", icon: <Plane />, categories: ["survival", "culture"] },
  { value: "work", label: "Work", icon: <Briefcase />, categories: ["work", "modern"] },
  { value: "roots", label: "Heritage", icon: <Sprout />, categories: ["culture", "relationships"] },
  { value: "fun", label: "Just for fun", icon: <PartyPopper />, categories: ["modern", "survival"] },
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

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="animate-fade-up space-y-3">
      <p className="flex items-center gap-2 font-display text-lg font-bold"><span className="grid size-6 place-items-center rounded-full bg-ink text-xs text-white">{n}</span>{title}</p>
      {children}
    </section>
  );
}

function Onboarding({ courses, onDone, initialLang }: { courses: Course[]; onDone: () => void; initialLang: string | null }) {
  const { go } = useLearner();
  const langs = useApi<{ languages: Language[] }>("/api/public/languages");
  const [lang, setLang] = useState<string | null>(initialLang);
  const askLang = !initialLang; // already chosen at sign-up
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

  const choice = (on: boolean) => cx(
    "relative flex rounded-2xl border bg-white text-left transition duration-200 active:scale-[0.98] [&_svg]:size-5",
    on ? "border-brand-500 ring-4 ring-brand-500/15" : "border-stone-200 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-lift",
  );

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <div className="flex animate-fade-up items-center gap-5">
        <Mascot size={80} mood="happy" />
        <div>
          <h1 className="font-display text-3xl font-bold sm:text-4xl">Welcome to Slangwise</h1>
          <p className="mt-1 text-stone-500">{askLang ? "Three" : "Two"} quick questions and we'll find your first lesson.</p>
        </div>
      </div>
      {askLang && <Step n={1} title="What language are you learning?">
        <div className="grid gap-3 sm:grid-cols-2">
          {(langs.data?.languages ?? []).map((l) => {
            const soon = l.status === "coming_soon";
            return (
              <button key={l.language_code} disabled={soon} onClick={() => setLang(l.language_code)} aria-pressed={lang === l.language_code}
                className={cx(choice(lang === l.language_code), "flex-col items-start p-4", soon && "cursor-not-allowed opacity-50 hover:translate-y-0 hover:shadow-none")}>
                <span className="font-semibold">{l.name}{soon && <span className="ml-2 text-xs font-medium text-stone-500">coming soon</span>}</span>
                <span className="text-sm text-stone-500">{l.region}</span>
              </button>
            );
          })}
        </div>
      </Step>}
      {lang && <Step n={askLang ? 2 : 1} title="Why are you learning?">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {GOALS.map((g) => (
            <button key={g.value} onClick={() => setGoal(g.value)} aria-pressed={goal === g.value} className={cx(choice(goal === g.value), "items-center gap-3 p-4 font-medium")}>
              <span className={cx("grid size-10 place-items-center rounded-xl transition", goal === g.value ? "bg-brand-600 text-white" : "bg-stone-100 text-stone-600")}>{g.icon}</span>
              {g.label}
            </button>
          ))}
        </div>
      </Step>}
      {lang && goal && (
        <Step n={askLang ? 3 : 2} title="How do you want to learn?">
          <div className="grid gap-3 sm:grid-cols-2">
            {([["course", <Target key="t" />, "One focused course", "Short and practical: handle one situation well."], ["path", <Route key="r" />, "A full path", "A guided sequence of courses, start to finish."]] as const).map(([v, icon, t, d]) => (
              <button key={v} onClick={() => setMode(v)} aria-pressed={mode === v} className={cx(choice(mode === v), "items-start gap-3 p-5")}>
                <span className={cx("grid size-10 shrink-0 place-items-center rounded-xl transition", mode === v ? "bg-brand-600 text-white" : "bg-stone-100 text-stone-600")}>{icon}</span>
                <span><span className="block font-semibold">{t}</span><span className="mt-0.5 block text-sm text-stone-500">{d}</span></span>
              </button>
            ))}
          </div>
        </Step>
      )}
      {recs.length > 0 && (
        <Step n={askLang ? 4 : 3} title="Pick your first course">
          <div className="stagger grid gap-4 sm:grid-cols-2">{recs.map((c) => <CourseCard key={c.course_id} course={c} onOpen={() => finish(c.course_id)} />)}</div>
        </Step>
      )}
      <ErrorNote message={error} />
      {lang && goal && mode && <Button variant="ghost" onClick={() => finish()}>Skip, I'll browse all courses<ArrowRight aria-hidden /></Button>}
    </div>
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
    <Card className="flex flex-col justify-between">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-stone-500">Streak</p>
        <Flame aria-hidden className={cx("size-5", today_done ? "text-orange-500" : current > 0 ? "text-orange-300" : "text-stone-300")} />
      </div>
      <p className="mt-3 font-display text-4xl font-bold"><CountUp value={current} /><span className="ml-1 text-base font-medium text-stone-400">{current === 1 ? "day" : "days"}</span></p>
      <ol className="mt-3 grid grid-cols-7 gap-1" aria-label="Last 7 days">
        {week.map((d, i) => {
          const isToday = i === week.length - 1;
          return (
            <li key={d.date} className="flex flex-col items-center gap-1">
              <span className={cx("h-1.5 w-full rounded-full", d.active ? "bg-orange-400" : isToday && at_risk ? "bg-orange-100 ring-1 ring-orange-300" : "bg-stone-200")} />
              <span aria-hidden className={cx("text-[10px] leading-none", isToday ? "font-semibold text-stone-700" : "text-stone-400")}>{WEEKDAY.format(dayOf(d.date))}</span>
              <span className="sr-only">{isToday ? "Today" : LONG_DAY.format(dayOf(d.date))}: {d.active ? "practiced" : "no lesson"}</span>
            </li>
          );
        })}
      </ol>
      <p className={cx("mt-2 text-xs", at_risk ? "font-medium text-orange-700" : "text-stone-500")}>{status}</p>
      {longest > current && <p className="mt-0.5 text-xs text-stone-400">Best: {longest} {longest === 1 ? "day" : "days"}</p>}
    </Card>
  );
}

export default function HomePage() {
  const { go, profile, refreshProfile } = useLearner();
  const catalog = useApi<{ courses: Course[] }>("/api/learner/courses");
  const enr = useApi<{ enrollments: Enrollment[] }>("/api/learner/enrollments");
  if (!profile || catalog.loading || enr.loading) return <Loading />;
  if (catalog.error) return <ErrorNote message={catalog.error} onRetry={catalog.reload} />;
  if (!profile.user.onboarded) return <Onboarding courses={catalog.data?.courses ?? []} onDone={refreshProfile} initialLang={profile.user.learning_language ?? null} />;

  const active = (enr.data?.enrollments ?? []).filter((e) => e.status === "active" && e.lesson_count > 0);
  const [lead, ...rest] = active;
  const catOf = (id: string) => catalog.data?.courses.find((c) => c.course_id === id)?.category;
  const { level } = profile;
  const { streak } = profile;
  return (
    <div className="space-y-8">
      <div className="animate-fade-up">
        <p className="text-sm font-medium text-stone-500">{greeting()}</p>
        <h1 className="font-display text-3xl font-bold sm:text-4xl">{profile.user.display_name ?? profile.user.username}</h1>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        {/* Lead: what to do next */}
        {lead ? (
          <button onClick={() => go("course", { id: lead.course_id })}
            className="group relative flex animate-fade-up flex-col overflow-hidden rounded-3xl bg-ink p-6 text-left text-white transition duration-200 hover:shadow-pop active:scale-[0.99] sm:p-8">
            <div aria-hidden className="absolute -top-24 -right-24 size-72 rounded-full bg-brand-600/50 blur-3xl transition-transform duration-500 group-hover:scale-125" />
            <p className="relative text-sm font-medium text-white/60">Continue where you left off</p>
            <div className="relative mt-4 flex items-center gap-4">
              <CourseCover category={catOf(lead.course_id)} size="lg" />
              <h2 className="font-display text-2xl leading-tight font-bold sm:text-3xl">{lead.title}</h2>
            </div>
            <div className="relative mt-8 flex items-end justify-between gap-4">
              <div className="flex-1">
                <div className="mb-2 flex justify-between text-sm text-white/70"><span>{lead.completed_count} of {lead.lesson_count} lessons</span><span className="tabular-nums">{Math.round((lead.completed_count / lead.lesson_count) * 100)}%</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-brand-400 transition-[width] duration-700" style={{ width: `${(lead.completed_count / lead.lesson_count) * 100}%` }} /></div>
              </div>
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white text-ink transition-transform group-hover:translate-x-1"><ArrowRight className="size-5" aria-hidden /></span>
            </div>
          </button>
        ) : (
          <div className="flex animate-fade-up flex-col items-start justify-between gap-6 rounded-3xl bg-ink p-6 text-white sm:p-8">
            <div>
              <p className="text-sm font-medium text-white/60">Nothing in progress</p>
              <h2 className="mt-2 font-display text-2xl font-bold sm:text-3xl">Start your first course</h2>
            </div>
            <Button variant="secondary" onClick={() => go("courses")}>Browse courses<ArrowRight aria-hidden /></Button>
          </div>
        )}

        {/* Stats */}
        <div className="grid animate-fade-up grid-cols-2 gap-4 [animation-delay:80ms] lg:grid-cols-1">
          <StreakCard streak={streak} />
          <Card className="flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-stone-500">{level.name}</p>
              <Trophy aria-hidden className="size-5 text-amber-500" />
            </div>
            <p className="mt-3 font-display text-4xl font-bold"><CountUp value={profile.user.xp} /><span className="ml-1 text-base font-medium text-stone-400">XP</span></p>
            <ProgressBar value={level.progress} tone="brand" className="mt-3 h-1.5" />
            <p className="mt-1.5 text-xs text-stone-500">{level.next_level ? `${level.xp_to_next} XP to ${level.next_level}` : "Max level reached"}</p>
          </Card>
        </div>
      </div>

      {rest.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-xl font-bold">Also in progress</h2>
          <div className="stagger grid gap-3 sm:grid-cols-2">
            {rest.map((e) => (
              <Card key={e.course_id} interactive onClick={() => go("course", { id: e.course_id })} className="flex items-center gap-4 p-4">
                <CourseCover category={catOf(e.course_id)} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{e.title}</p>
                  <ProgressBar value={e.completed_count / e.lesson_count} className="mt-2 h-1.5" />
                  <p className="mt-1 text-xs text-stone-500 tabular-nums">{e.completed_count}/{e.lesson_count} lessons</p>
                </div>
                <ArrowRight className="size-5 text-stone-300" aria-hidden />
              </Card>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-3 font-display text-xl font-bold">Practice</h2>
        <div className="stagger grid gap-3 sm:grid-cols-3">
          {([["studio", <SlidersHorizontal key="s" />, "Translator Studio", "Rewrite any sentence in a different tone or style."], ["chat", <MessagesSquare key="c" />, "Conversation practice", "Chat with AI characters and get feedback."], ["tama-ba", <Vote key="v" />, "Which sounds right?", "Vote on the more natural phrasing."]] as const).map(([p, icon, t, d]) => (
            <button key={p} onClick={() => go(p)} className="group flex items-start gap-3 rounded-2xl border border-stone-200/80 bg-white p-4 text-left shadow-soft transition duration-200 hover:-translate-y-0.5 hover:shadow-lift active:scale-[0.98]">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 transition group-hover:bg-brand-600 group-hover:text-white [&_svg]:size-5">{icon}</span>
              <span className="min-w-0"><span className="block font-semibold">{t}</span><span className="mt-0.5 block text-sm text-stone-500">{d}</span></span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
