import { speakNatural } from "../../lib/tts";
import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Volume2, XCircle } from "lucide-react";
import type { AttemptResult, Exercise, ExerciseContent } from "../../interface";
import { Button, Textarea, cx, ScoreChip } from "../ui";

const TYPE_LABEL: Record<string, string> = {
  textbook_vs_totoo: "Textbook vs Totoo",
  fix_the_textbook: "Fix the textbook",
  fill_particle: "Fill the particle",
  decode_text: "Decode the text",
  reply_to_gc: "Reply to the GC",
  hidden_meaning: "Hidden meaning",
  pick_the_laugh: "Pick the laugh",
  listen_and_choose: "Listen and choose",
  translate_casual: "Say it casually",
};
const FREE = new Set(["fix_the_textbook", "translate_casual"]);

/** Stable shuffle per exercise so option order doesn't leak the answer but doesn't jump on re-render. */
function shuffled<T>(items: T[], seed: string): T[] {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    h = (h * 1103515245 + 12345) >>> 0;
    const j = h % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Plays text in a natural Filipino voice (server TTS, browser voice as fallback). */
export function speak(text: string, languageCode = "tl-taglish") {
  void speakNatural(text, languageCode);
}

export default function ExerciseView({
  exercise, onSubmit, result, submitting, languageCode,
}: {
  exercise: Pick<Exercise, "exercise_id" | "type" | "prompt"> & { content: ExerciseContent };
  onSubmit: (answer: string) => void;
  result: AttemptResult | null;
  submitting?: boolean;
  languageCode?: string;
}) {
  const [choice, setChoice] = useState<string | null>(null);
  const [text, setText] = useState("");
  const c = exercise.content;
  const options = useMemo(() => shuffled(c.options ?? [], exercise.exercise_id), [c.options, exercise.exercise_id]);
  const free = FREE.has(exercise.type);
  const locked = !!result;
  const answer = free ? text.trim() : choice;

  // Keyboard: 1-9 picks an option, Enter checks.
  useEffect(() => {
    if (free || locked) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,textarea,[role=dialog]")) return;
      const n = Number(e.key);
      if (n >= 1 && n <= options.length) setChoice(options[n - 1]);
      else if (e.key === "Enter" && choice) { e.preventDefault(); onSubmit(choice); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [free, locked, options, choice, onSubmit]);

  return (
    <div className="space-y-4">
      <p className="text-xs font-semibold tracking-wide text-brand-600 uppercase">{TYPE_LABEL[exercise.type] ?? exercise.type}</p>
      <h2 className="font-display text-2xl font-bold leading-snug">{exercise.prompt}</h2>

      {exercise.type === "fix_the_textbook" && c.textbook && (
        <div className="rounded-2xl bg-stone-50 p-4 ring-1 ring-stone-200">
          <p className="text-xs font-semibold uppercase text-stone-400">Textbook says</p>
          <p className="text-lg text-stone-600">{c.textbook}</p>
        </div>
      )}
      {exercise.type === "fill_particle" && c.sentence && (
        <p className="rounded-2xl bg-stone-50 p-5 text-center text-2xl font-semibold ring-1 ring-stone-200">
          {c.sentence.split("___").map((part, i, arr) => (
            <span key={i}>
              {part}
              {i < arr.length - 1 && (
                <span key={choice ?? "blank"} className={cx("mx-1 inline-block min-w-16 border-b-[3px] px-2 transition-colors", choice ? "animate-bounce-in border-brand-600 text-brand-700" : "border-stone-300 text-transparent")}>
                  {choice ?? "____"}
                </span>
              )}
            </span>
          ))}
        </p>
      )}
      {exercise.type === "reply_to_gc" && c.gc_messages && (
        <div className="space-y-2 rounded-2xl bg-stone-50 p-3 ring-1 ring-stone-200" aria-label="Group chat">
          {c.gc_messages.map((m, i) => (
            <div key={i} className="max-w-[85%] animate-fade-up rounded-2xl rounded-tl-sm bg-white px-3.5 py-2 shadow-soft" style={{ animationDelay: `${i * 120}ms` }}>
              <p className="text-xs font-semibold text-brand-600">{m.from}</p>
              <p>{m.text}</p>
            </div>
          ))}
        </div>
      )}
      {exercise.type === "listen_and_choose" && c.speak_text && (
        <Button variant="secondary" size="lg" onClick={() => speak(c.speak_text!, languageCode)} className="w-full">
          <Volume2 aria-hidden />Play audio
        </Button>
      )}

      {free ? (
        <Textarea
          aria-label="Your answer" value={text} disabled={locked} onChange={(e) => setText(e.target.value)}
          placeholder="Type it the way you'd actually say it..." maxLength={500}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && answer && !locked) { e.preventDefault(); onSubmit(answer); } }}
        />
      ) : (
        <div className={cx("grid gap-2.5", exercise.type === "fill_particle" && "grid-cols-2")} role="radiogroup">
          {options.map((o, i) => {
            const isPicked = choice === o;
            const isRight = result && result.correct_answer === o;
            const isWrongPick = result && isPicked && !result.is_correct;
            return (
              <button
                key={o} role="radio" aria-checked={isPicked} disabled={locked} onClick={() => setChoice(o)}
                className={cx(
                  "group flex min-h-14 items-center gap-3 rounded-xl border px-4 py-3 text-left text-base font-medium transition duration-150",
                  !locked && "active:scale-[0.98]",
                  !result && isPicked && "border-brand-500 bg-brand-50 ring-4 ring-brand-500/15",
                  !result && !isPicked && "border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50",
                  isRight && "border-emerald-500 bg-emerald-50 ring-4 ring-emerald-500/15",
                  isWrongPick && "border-rose-400 bg-rose-50",
                  result && !isRight && !isWrongPick && "border-stone-200 bg-white opacity-50",
                )}
              >
                <kbd aria-hidden className={cx("grid size-6 shrink-0 place-items-center rounded-md border text-xs font-semibold transition",
                  isRight ? "border-emerald-500 bg-emerald-500 text-white" : isWrongPick ? "border-rose-400 bg-rose-400 text-white" : isPicked ? "border-brand-600 bg-brand-600 text-white" : "border-stone-200 text-stone-400 group-hover:border-stone-300")}>{i + 1}</kbd>
                <span className="flex-1">{o}</span>
                {isRight && <CheckCircle2 aria-hidden className="size-5 animate-bounce-in text-emerald-600" />}
                {isWrongPick && <XCircle aria-hidden className="size-5 animate-bounce-in text-rose-500" />}
              </button>
            );
          })}
        </div>
      )}

      {!result && (
        <Button size="lg" className="w-full" disabled={!answer} loading={submitting} onClick={() => answer && onSubmit(answer)}>
          Check answer
        </Button>
      )}
      {result && <FeedbackPanel result={result} />}
    </div>
  );
}

export function FeedbackPanel({ result }: { result: AttemptResult }) {
  return (
    <div className="animate-pop space-y-3">
      <div className={cx("rounded-2xl p-4 ring-1", result.is_correct ? "bg-emerald-50 text-emerald-900 ring-emerald-200" : "bg-rose-50 text-rose-900 ring-rose-200")}>
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-2 font-display text-lg font-bold">
            {result.is_correct ? <CheckCircle2 className="size-5 text-emerald-600" aria-hidden /> : <XCircle className="size-5 text-rose-500" aria-hidden />}
            {result.is_correct ? "Correct" : "Not quite"}
          </p>
          {result.tunog_tao_score !== null && <ScoreChip score={result.tunog_tao_score} />}
        </div>
        {result.feedback && <p className="mt-1">{result.feedback}</p>}
        {!result.is_correct && result.correct_answer && <p className="mt-1"><span className="font-semibold">Answer:</span> {result.correct_answer}</p>}
        {result.explanation && <p className="mt-1 text-sm opacity-90">{result.explanation}</p>}
      </div>
      {(result.textbook || result.totoo) && (
        <div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-stone-200 bg-white" aria-label="Textbook versus natural">
          <div className="bg-stone-50 p-3">
            <p className="text-xs font-medium text-stone-400">Textbook</p>
            <p className="text-stone-500">{result.textbook ?? "-"}</p>
          </div>
          <div className="p-3">
            <p className="text-xs font-medium text-emerald-700">How people say it</p>
            <p className="font-semibold">{result.totoo ?? "-"}</p>
          </div>
        </div>
      )}
    </div>
  );
}
