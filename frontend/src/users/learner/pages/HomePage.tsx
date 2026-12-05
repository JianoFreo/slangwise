import { useState } from "react";
import { api, errMsg } from "../../../lib/axios";
import { useApi } from "../../../lib/useApi";
import { updateStoredUser } from "../../../lib/session";
import type { Course, LearningGoal } from "../../../interface";
import { Button, Card, ErrorNote, Loading, PageTitle, ProgressBar, cx } from "../../../components/ui";
import Mascot from "../../../components/Mascot";
import CourseCard from "../components/Catalog/CourseCard";
import { useLearner } from "../Learner";

const GOALS: { value: LearningGoal; label: string; icon: string; categories: string[] }[] = [
  { value: "family", label: "Family", icon: "👨‍👩‍👧", categories: ["culture", "relationships", "survival"] },
  { value: "partner", label: "Jowa", icon: "💘", categories: ["relationships", "modern"] },
  { value: "travel", label: "Travel", icon: "✈️", categories: ["survival", "culture"] },
  { value: "work", label: "Work", icon: "💼", categories: ["work", "modern"] },
  { value: "roots", label: "Roots", icon: "🌱", categories: ["culture", "relationships"] },
  { value: "fun", label: "Fun", icon: "🎉", categories: ["modern", "survival"] },
];

interface Enrollment { course_id: string; title: string; cover_emoji: string; status: string; lesson_count: number; completed_count: number; next_lesson_id: string | null }

function recommend(courses: Course[], goal: LearningGoal | null, mode: "course" | "path") {
  const cats = GOALS.find((g) => g.value === goal)?.categories ?? [];
  const open = courses.filter((c) => c.language_status !== "coming_soon");
  const pool = mode === "path" ? open.filter((c) => c.course_type === "full_path") : open.filter((c) => c.course_type !== "full_path");
  const list = (pool.length ? pool : open).slice();
  return list.sort((a, b) => {
    const ra = cats.indexOf(a.category), rb = cats.indexOf(b.category);
    return (ra < 0 ? 99 : ra) - (rb < 0 ? 99 : rb) || (a.language_code === "tl-taglish" ? -1 : 1);
  }).slice(0, 4);
}

function Onboarding({ courses, onDone }: { courses: Course[]; onDone: () => void }) {
  const { go } = useLearner();
  const [goal, setGoal] = useState<LearningGoal | null>(null);
  const [mode, setMode] = useState<"course" | "path" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recs = goal && mode ? recommend(courses, goal, mode) : [];

  async function finish(courseId?: string) {
    try {
      const { data } = await api.patch("/api/learner/profile", { learning_goal: goal, onboarded: true });
      updateStoredUser(data.user);
      onDone();
      if (courseId) go("course", { id: courseId });
    } catch (e) { setError(errMsg(e)); }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Mascot size={88} mood="happy" />
        <div>
          <h1 className="font-display text-3xl font-extrabold">Uy, welcome!</h1>
          <p className="text-stone-600">Ako si Tarsi. Bakit gusto mong matuto?</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {GOALS.map((g) => (
          <button key={g.value} onClick={() => setGoal(g.value)} aria-pressed={goal === g.value}
            className={cx("flex min-h-24 flex-col items-center justify-center gap-1 rounded-3xl border-2 bg-white p-3 font-extrabold transition",
              goal === g.value ? "border-jeep-500 bg-rose-50" : "border-stone-200 hover:border-stone-400")}>
            <span className="text-3xl" aria-hidden>{g.icon}</span>{g.label}
          </button>
        ))}
      </div>
      {goal && (
        <div className="animate-pop space-y-3">
          <p className="font-display text-xl font-extrabold">Paano mo gustong mag-aral?</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {([["course", "🎯", "Pick a specific course", "Short, focused: survive one situation."], ["path", "🛣️", "Full path", "A guided sequence of courses, start to finish."]] as const).map(([v, icon, t, d]) => (
              <button key={v} onClick={() => setMode(v)} aria-pressed={mode === v}
                className={cx("rounded-3xl border-2 bg-white p-4 text-left transition", mode === v ? "border-jeep-500 bg-rose-50" : "border-stone-200 hover:border-stone-400")}>
                <p className="text-lg font-extrabold"><span aria-hidden>{icon}</span> {t}</p>
                <p className="text-sm text-stone-600">{d}</p>
              </button>
            ))}
          </div>
        </div>
      )}
      {recs.length > 0 && (
        <div className="animate-pop space-y-3">
          <p className="font-display text-xl font-extrabold">Recommended for you</p>
          <div className="grid gap-3 sm:grid-cols-2">{recs.map((c) => <CourseCard key={c.course_id} course={c} onOpen={() => finish(c.course_id)} />)}</div>
        </div>
      )}
      <ErrorNote message={error} />
      {goal && mode && <Button variant="ghost" onClick={() => finish()}>Skip, browse all courses</Button>}
    </div>
  );
}

export default function HomePage() {
  const { go, profile, refreshProfile } = useLearner();
  const catalog = useApi<{ courses: Course[] }>("/api/learner/courses");
  const enr = useApi<{ enrollments: Enrollment[] }>("/api/learner/enrollments");
  if (!profile || catalog.loading || enr.loading) return <Loading />;
  if (catalog.error) return <ErrorNote message={catalog.error} onRetry={catalog.reload} />;
  if (!profile.user.onboarded) return <Onboarding courses={catalog.data?.courses ?? []} onDone={refreshProfile} />;

  const active = (enr.data?.enrollments ?? []).filter((e) => e.status === "active" && e.lesson_count > 0);
  const { level } = profile;
  return (
    <div className="space-y-6">
      <PageTitle title={`Kumusta, ${profile.user.display_name ?? profile.user.username}!`} subtitle="Tuloy-tuloy lang. Isang lesson lang today?" />
      <Card className="flex flex-wrap items-center gap-4 bg-gradient-to-br from-sun-100 to-white">
        <Mascot size={64} mood={profile.user.streak_days > 0 ? "happy" : "chill"} />
        <div className="min-w-48 flex-1">
          <p className="font-extrabold">{level.name} <span className="font-semibold text-stone-500">· {profile.user.xp} XP</span></p>
          <ProgressBar value={level.progress} tone="sun" className="mt-1" />
          <p className="mt-1 text-xs font-bold text-stone-500">{level.next_level ? `${level.xp_to_next} XP to ${level.next_level}` : "Max level. Pinoy na Pinoy ka na!"}</p>
        </div>
        <div className="text-center"><p className="font-display text-3xl font-extrabold text-orange-600">🔥 {profile.user.streak_days}</p><p className="text-xs font-bold text-stone-500">day streak</p></div>
      </Card>

      <section>
        <h2 className="mb-3 font-display text-2xl font-extrabold">Continue learning</h2>
        {active.length === 0 ? (
          <Card className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-bold text-stone-600">Wala ka pang active course.</p>
            <Button onClick={() => go("courses")}>Browse courses</Button>
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {active.map((e) => (
              <Card key={e.course_id} className="flex items-center gap-3">
                <span className="text-4xl" aria-hidden>{e.cover_emoji}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-extrabold">{e.title}</p>
                  <ProgressBar value={e.completed_count / e.lesson_count} className="mt-1" />
                  <p className="mt-1 text-xs font-bold text-stone-500">{e.completed_count}/{e.lesson_count} lessons</p>
                </div>
                <Button size="sm" onClick={() => go("course", { id: e.course_id })}>Tuloy</Button>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {([["studio", "🎛️", "Translator Studio", "Dial the register and the spelling."], ["chat", "💬", "Chat with a persona", "Practice with Tita Baby, Kuya Driver..."], ["tama-ba", "🗳️", "Tama ba?", "Vote on which one sounds real."]] as const).map(([p, icon, t, d]) => (
          <button key={p} onClick={() => go(p)} className="rounded-3xl border-2 border-stone-200 bg-white p-4 text-left transition hover:border-jeep-500">
            <p className="text-2xl" aria-hidden>{icon}</p><p className="font-extrabold">{t}</p><p className="text-sm text-stone-600">{d}</p>
          </button>
        ))}
      </section>
    </div>
  );
}
