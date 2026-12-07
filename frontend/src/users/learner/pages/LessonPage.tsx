import { useState } from "react";
import { Link } from "react-router";
import { api, errMsg } from "../../../lib/axios";
import { useApi } from "../../../lib/useApi";
import type { AttemptResult, Exercise, LessonCompleteResult, Persona } from "../../../interface";
import { ArrowLeft, ArrowRight, Award, Flame, GraduationCap, Heart, ListChecks, MessagesSquare, RotateCcw, Sparkles, Swords, Target, X } from "lucide-react";
import { Button, Card, CountUp, ErrorNote, Loading, Pill, ProgressBar, cx } from "../../../components/ui";
import Confetti from "../../../components/Confetti";
import { Avatar } from "../../../components/CourseCover";
import Mascot from "../../../components/Mascot";
import ExerciseView from "../../../components/exercise/ExerciseView";
import SuggestButton from "../components/Lesson/SuggestButton";
import { play } from "../../../lib/sfx";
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
      if (r.new_badges.length) setTimeout(() => play("badge"), 900);
      refreshProfile();
    } catch (e) { setActionError(errMsg(e)); } finally { setSubmitting(false); }
  }

  function retry() { setResults({}); setIdx(0); setHearts(HEARTS); setFinal(null); reload(); }

  // ---------- results screen ----------
  if (final) {
    return (
      <div className="mx-auto max-w-lg space-y-6 py-4 text-center">
        {final.passed && <Confetti />}
        <div className="animate-bounce-in"><Mascot size={112} mood={final.passed ? "happy" : "sad"} className="mx-auto" /></div>
        <div className="animate-fade-up">
          <h1 className="font-display text-4xl font-bold">{final.passed ? "Lesson complete" : "Almost there"}</h1>
          <p className="mt-2 text-stone-500">{final.passed ? "Nice work. Keep the momentum going." : "You need 60% to pass. Give it another go."}</p>
        </div>
        <div className="stagger grid grid-cols-3 gap-3">
          <Card className="p-4"><Target className="mx-auto size-5 text-brand-600" aria-hidden /><p className="mt-2 font-display text-3xl font-bold"><CountUp value={final.score} />%</p><p className="text-xs text-stone-500">Score</p></Card>
          <Card className="p-4"><Sparkles className="mx-auto size-5 text-amber-500" aria-hidden /><p className="mt-2 font-display text-3xl font-bold">+<CountUp value={final.xp_earned} /></p><p className="text-xs text-stone-500">XP</p></Card>
          <Card className="p-4"><Flame className="mx-auto size-5 text-orange-500" aria-hidden /><p className="mt-2 font-display text-3xl font-bold"><CountUp value={final.streak_days} /></p><p className={cx("text-xs", final.streak_extended ? "font-medium text-orange-700" : "text-stone-500")}>{final.streak_extended ? "Streak extended" : "Day streak"}</p></Card>
        </div>
        {final.new_badges.length > 0 && (
          <Card className="animate-pop">
            <p className="text-sm font-medium text-stone-500">New badge{final.new_badges.length > 1 ? "s" : ""} unlocked</p>
            <div className="mt-3 flex flex-wrap justify-center gap-3">{final.new_badges.map((b) => (
              <span key={b.badge_code} className="inline-flex animate-bounce-in items-center gap-2 rounded-full bg-amber-50 py-1.5 pr-3.5 pl-1.5 font-semibold ring-1 ring-amber-200">
                <span className="grid size-7 place-items-center rounded-full bg-amber-400 text-white"><Award className="size-4" aria-hidden /></span>{b.name}
              </span>
            ))}</div>
          </Card>
        )}
        {final.certificate && (
          <Card className="animate-pop border-emerald-200 bg-emerald-50">
            <GraduationCap className="mx-auto size-8 text-emerald-600" aria-hidden />
            <p className="mt-2 font-display text-xl font-bold">{final.certificate.title}</p>
            <Link to={`/cert/${final.certificate.certificate_id}`}><Button variant="success" className="mt-3">View certificate</Button></Link>
          </Card>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          {!final.passed && <Button onClick={retry}><RotateCcw aria-hidden />Try again</Button>}
          <Button variant={final.passed ? "primary" : "secondary"} onClick={() => go("course", { id: lesson.course_id })}>Back to course</Button>
        </div>
      </div>
    );
  }

  // ---------- intro / boss screen ----------
  if (!started || lesson.is_boss) {
    return (
      <div className="mx-auto max-w-xl space-y-5">
        <button onClick={() => go("course", { id: lesson.course_id })} className="group inline-flex items-center gap-1.5 text-sm font-medium text-stone-500 hover:text-ink"><ArrowLeft className="size-4 transition group-hover:-translate-x-0.5" aria-hidden />{lesson.course_title}</button>
        <Card className="p-6 sm:p-8">
          <p className="text-xs font-semibold tracking-wide text-brand-600 uppercase">{lesson.unit_title}</p>
          <h1 className="mt-1 font-display text-3xl font-bold">{lesson.title}</h1>
          {lesson.is_boss && lesson.persona && (
            <div className="my-5 flex items-center gap-4 rounded-2xl bg-stone-50 p-4 ring-1 ring-stone-200">
              <Avatar name={lesson.persona.name} size={52} />
              <div><p className="font-semibold">Chat with {lesson.persona.name}</p><p className="text-sm text-stone-500">{lesson.persona.scenario}</p></div>
            </div>
          )}
          {lesson.intro_md && <div className="mt-4 leading-relaxed text-stone-700"><Md text={lesson.intro_md} /></div>}
          <div className="mt-5 flex flex-wrap gap-2">
            {lesson.is_boss
              ? <><Pill><MessagesSquare aria-hidden />{lesson.boss_min_turns}+ replies</Pill><Pill><Target aria-hidden />Pass at {lesson.boss_pass_score}</Pill></>
              : <Pill><ListChecks aria-hidden />{exercises.length} exercises</Pill>}
            <Pill tone="amber"><Sparkles aria-hidden />+{lesson.xp_reward} XP</Pill>
          </div>
          <div className="mt-6">
            {lesson.is_boss
              ? <Button size="lg" className="w-full" loading={bossLoading} onClick={startBoss}><Swords aria-hidden />Start the conversation</Button>
              : <Button size="lg" className="w-full" disabled={!exercises.length} onClick={() => setStarted(true)}>Start lesson<ArrowRight aria-hidden /></Button>}
          </div>
          <div className="mt-3"><ErrorNote message={actionError} /></div>
        </Card>
      </div>
    );
  }

  // ---------- player ----------
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="flex items-center gap-4">
        <button onClick={() => go("course", { id: lesson.course_id })} aria-label="Quit lesson" className="grid size-9 shrink-0 place-items-center rounded-lg text-stone-400 transition hover:bg-stone-100 hover:text-ink"><X className="size-5" aria-hidden /></button>
        <ProgressBar value={(idx + (result ? 1 : 0)) / exercises.length} tone="brand" className="h-3" />
        <span className="inline-flex items-center gap-1 font-semibold whitespace-nowrap text-rose-500 tabular-nums" aria-label={`${hearts} hearts left`}>
          <Heart key={hearts} className={cx("size-5 fill-current", hearts < HEARTS && "animate-bounce-in")} aria-hidden />{hearts}
        </span>
      </div>
      <p className="text-xs font-medium text-stone-400 tabular-nums">Question {idx + 1} of {exercises.length}</p>
      <Card key={current.exercise_id} className={cx("animate-pop p-6", result && !result.is_correct && "animate-shake")}>
        <ExerciseView exercise={current} onSubmit={submit} result={result ?? null} submitting={submitting} languageCode={lesson.language_code} />
      </Card>
      <ErrorNote message={actionError} />
      {result && (
        <div className="flex animate-fade-up flex-wrap items-center justify-between gap-2">
          <SuggestButton languageCode={lesson.language_code} context={`Lesson "${lesson.title}": ${current.prompt}`} original={result.totoo ?? result.correct_answer ?? ""} />
          <Button size="lg" autoFocus variant={result.is_correct ? "success" : "primary"} loading={submitting} onClick={next}>
            {idx < exercises.length - 1 ? "Continue" : "Finish"}<ArrowRight aria-hidden />
          </Button>
        </div>
      )}
      {hearts === 0 && !result && <p className="text-center text-sm text-stone-500">Out of hearts, but keep going. Hearts are just for fun.</p>}
    </div>
  );
}
