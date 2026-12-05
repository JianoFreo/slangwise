import { useState } from "react";
import { Link } from "react-router";
import { api, errMsg } from "../../../lib/axios";
import { useApi } from "../../../lib/useApi";
import type { AttemptResult, Exercise, LessonCompleteResult, Persona } from "../../../interface";
import { Button, Card, ErrorNote, Loading, ProgressBar } from "../../../components/ui";
import Mascot from "../../../components/Mascot";
import ExerciseView from "../../../components/exercise/ExerciseView";
import SuggestButton from "../components/Lesson/SuggestButton";
import { useLearner } from "../Learner";

interface LessonData {
  lesson_id: string; title: string; intro_md: string | null; xp_reward: number; is_boss: boolean;
  boss_pass_score: number; boss_min_turns: number; course_id: string; course_title: string; unit_title: string; language_code: string;
  persona: (Pick<Persona, "persona_id" | "name" | "avatar_emoji" | "scenario" | "opening_line">) | null;
  exercises: Exercise[];
}

/** Tiny markdown: **bold**, *italic*, blank-line paragraphs. Text is escaped by React. */
export function Md({ text }: { text: string }) {
  return (
    <>
      {text.split(/\n{2,}/).map((para, i) => (
        <p key={i} className="mb-2 last:mb-0">
          {para.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((seg, j) =>
            seg.startsWith("**") ? <strong key={j}>{seg.slice(2, -2)}</strong> : seg.startsWith("*") && seg.length > 2 ? <em key={j}>{seg.slice(1, -1)}</em> : seg)}
        </p>
      ))}
    </>
  );
}

const HEARTS = 5;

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

  if (loading) return <Loading />;
  if (error || !data) return (
    <div className="mx-auto max-w-xl space-y-3"><ErrorNote message={error ?? "Not found"} /><Button variant="secondary" onClick={() => history.back()}>Back</Button></div>
  );
  const lesson = data.lesson;
  const exercises = lesson.exercises;
  const current = exercises[idx];
  const result = current ? results[current.exercise_id] : undefined;

  async function startBoss() {
    setBossLoading(true); setActionError(null);
    try {
      const { data: s } = await api.post<{ session_id: string }>("/api/learner/chat/sessions", { lesson_id: lesson.lesson_id });
      go("chat", { id: s.session_id });
    } catch (e) { setActionError(errMsg(e)); } finally { setBossLoading(false); }
  }

  async function submit(answer: string) {
    setSubmitting(true); setActionError(null);
    try {
      const { data: r } = await api.post<AttemptResult & { attempt_id: string }>(`/api/learner/exercises/${current.exercise_id}/attempt`, { answer });
      setResults((p) => ({ ...p, [current.exercise_id]: r }));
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
      refreshProfile();
    } catch (e) { setActionError(errMsg(e)); } finally { setSubmitting(false); }
  }

  function retry() { setResults({}); setIdx(0); setHearts(HEARTS); setFinal(null); reload(); }

  // ---------- results screen ----------
  if (final) {
    return (
      <div className="mx-auto max-w-lg space-y-4 text-center">
        <Mascot size={120} mood={final.passed ? "happy" : "sad"} className="mx-auto" />
        <h1 className="font-display text-4xl font-extrabold">{final.passed ? "Ang galing mo!" : "Konti na lang!"}</h1>
        <p className="text-stone-600">{final.passed ? "Lesson complete." : "You need 60% to pass. Try ulit?"}</p>
        <div className="grid grid-cols-3 gap-3">
          <Card className="p-3"><p className="text-xs font-bold text-stone-500">Score</p><p className="font-display text-3xl font-extrabold">{final.score}%</p></Card>
          <Card className="p-3"><p className="text-xs font-bold text-stone-500">XP</p><p className="font-display text-3xl font-extrabold text-amber-600">+{final.xp_earned}</p></Card>
          <Card className="p-3"><p className="text-xs font-bold text-stone-500">Streak</p><p className="font-display text-3xl font-extrabold text-orange-600">🔥{final.streak_days}</p></Card>
        </div>
        {final.new_badges.length > 0 && (
          <Card className="animate-pop bg-sun-50">
            <p className="font-extrabold">New badge{final.new_badges.length > 1 ? "s" : ""}!</p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">{final.new_badges.map((b) => <span key={b.badge_code} className="font-bold"><span className="text-2xl">{b.emoji}</span> {b.name}</span>)}</div>
          </Card>
        )}
        {final.certificate && (
          <Card className="animate-pop border-banig-500 bg-emerald-50">
            <p className="font-display text-2xl font-extrabold">🎓 {final.certificate.title}</p>
            <Link to={`/cert/${final.certificate.certificate_id}`}><Button variant="success" className="mt-2">View certificate</Button></Link>
          </Card>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          {!final.passed && <Button onClick={retry}>Try again</Button>}
          <Button variant={final.passed ? "primary" : "secondary"} onClick={() => go("course", { id: lesson.course_id })}>Back to course</Button>
        </div>
      </div>
    );
  }

  // ---------- intro / boss screen ----------
  if (!started || lesson.is_boss) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <button onClick={() => go("course", { id: lesson.course_id })} className="text-sm font-bold text-stone-500 hover:underline">← {lesson.course_title}</button>
        <Card>
          <p className="text-xs font-extrabold uppercase text-sky-600">{lesson.unit_title}</p>
          <h1 className="font-display text-3xl font-extrabold">{lesson.title}</h1>
          {lesson.is_boss && lesson.persona && (
            <div className="my-4 flex items-center gap-3 rounded-2xl bg-rose-50 p-3">
              <span className="text-5xl" aria-hidden>{lesson.persona.avatar_emoji}</span>
              <div><p className="font-extrabold">vs. {lesson.persona.name}</p><p className="text-sm text-stone-600">{lesson.persona.scenario}</p></div>
            </div>
          )}
          {lesson.intro_md && <div className="mt-3 text-stone-700"><Md text={lesson.intro_md} /></div>}
          <p className="mt-3 text-sm font-bold text-stone-500">
            {lesson.is_boss ? `At least ${lesson.boss_min_turns} replies · pass with Tunog Tao ${lesson.boss_pass_score}+` : `${exercises.length} exercises`} · +{lesson.xp_reward} XP
          </p>
          <div className="mt-4">
            {lesson.is_boss
              ? <Button size="lg" className="w-full" loading={bossLoading} onClick={startBoss}>🥊 Start boss chat</Button>
              : <Button size="lg" className="w-full" disabled={!exercises.length} onClick={() => setStarted(true)}>Tara, simulan!</Button>}
          </div>
          <div className="mt-3"><ErrorNote message={actionError} /></div>
        </Card>
      </div>
    );
  }

  // ---------- player ----------
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={() => go("course", { id: lesson.course_id })} aria-label="Quit lesson" className="text-2xl font-bold text-stone-400 hover:text-ink">✕</button>
        <ProgressBar value={(idx + (result ? 1 : 0)) / exercises.length} />
        <span className="whitespace-nowrap font-extrabold text-jeep-500" aria-label={`${hearts} hearts left`}>❤️ {hearts}</span>
      </div>
      <Card key={current.exercise_id} className="animate-pop">
        <ExerciseView exercise={current} onSubmit={submit} result={result ?? null} submitting={submitting} languageCode={lesson.language_code} />
      </Card>
      <ErrorNote message={actionError} />
      {result && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SuggestButton languageCode={lesson.language_code} context={`Lesson "${lesson.title}": ${current.prompt}`} original={result.totoo ?? result.correct_answer ?? ""} />
          <Button size="lg" variant={result.is_correct ? "success" : "primary"} loading={submitting} onClick={next}>
            {idx < exercises.length - 1 ? "Next" : "Finish"}
          </Button>
        </div>
      )}
      {hearts === 0 && !result && <p className="text-center text-sm font-bold text-stone-500">Ubos na ang hearts, pero tuloy lang! (Hearts are just for fun.)</p>}
    </div>
  );
}
