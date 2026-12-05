import { useMemo, useState } from "react";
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

export function speak(text: string, lang = "fil-PH") {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  u.voice = voices.find((v) => v.lang.startsWith("fil") || v.lang.startsWith("tl")) ?? null;
  u.lang = lang;
  u.rate = 0.9;
  window.speechSynthesis.speak(u);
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

  return (
    <div className="space-y-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">{TYPE_LABEL[exercise.type] ?? exercise.type}</p>
      <h2 className="font-display text-2xl font-bold leading-snug">{exercise.prompt}</h2>

      {exercise.type === "fix_the_textbook" && c.textbook && (
        <div className="rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50 p-4">
          <p className="text-xs font-semibold uppercase text-stone-400">Textbook says</p>
          <p className="text-lg text-stone-600">{c.textbook}</p>
        </div>
      )}
      {exercise.type === "fill_particle" && c.sentence && (
        <p className="rounded-2xl bg-amber-100 p-4 text-center text-2xl font-semibold">
          {c.sentence.split("___").map((part, i, arr) => (
            <span key={i}>
              {part}
              {i < arr.length - 1 && (
                <span className={cx("mx-1 inline-block min-w-16 border-b-4 px-2", choice ? "border-brand-600 text-brand-700" : "border-stone-400 text-transparent")}>
                  {choice ?? "____"}
                </span>
              )}
            </span>
          ))}
        </p>
      )}
      {exercise.type === "reply_to_gc" && c.gc_messages && (
        <div className="space-y-2 rounded-2xl bg-brand-50 p-3" aria-label="Group chat">
          {c.gc_messages.map((m, i) => (
            <div key={i} className="max-w-[85%] rounded-2xl rounded-tl-sm bg-white px-3 py-2 shadow-sm">
              <p className="text-xs font-semibold text-brand-600">{m.from}</p>
              <p>{m.text}</p>
            </div>
          ))}
        </div>
      )}
      {exercise.type === "listen_and_choose" && c.speak_text && (
        <Button variant="secondary" size="lg" onClick={() => speak(c.speak_text!, languageCode === "ceb" ? "ceb-PH" : "fil-PH")} className="w-full">
          🔊 Play audio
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
          {options.map((o) => {
            const isPicked = choice === o;
            const isRight = result && result.correct_answer === o;
            const isWrongPick = result && isPicked && !result.is_correct;
            return (
              <button
                key={o} role="radio" aria-checked={isPicked} disabled={locked} onClick={() => setChoice(o)}
                className={cx(
                  "min-h-14 rounded-2xl border-2 px-4 py-3 text-left text-lg font-bold transition",
                  !result && isPicked && "border-brand-500 bg-brand-50",
                  !result && !isPicked && "border-stone-200 bg-white hover:border-stone-400",
                  isRight && "border-emerald-500 bg-emerald-50",
                  isWrongPick && "border-brand-600 bg-rose-50",
                  result && !isRight && !isWrongPick && "border-stone-200 bg-white opacity-60",
                )}
              >
                {o}
              </button>
            );
          })}
        </div>
      )}

      {!result && (
        <Button size="lg" className="w-full" disabled={!answer} loading={submitting} onClick={() => answer && onSubmit(answer)}>
          Check
        </Button>
      )}
      {result && <FeedbackPanel result={result} />}
    </div>
  );
}

export function FeedbackPanel({ result }: { result: AttemptResult }) {
  return (
    <div className="animate-pop space-y-3">
      <div className={cx("rounded-2xl p-4", result.is_correct ? "bg-emerald-50 text-emerald-900" : "bg-rose-50 text-rose-900")}>
        <div className="flex items-center justify-between gap-2">
          <p className="font-display text-xl font-bold">{result.is_correct ? "Tama! 🎉" : "Ay, sayang! 😅"}</p>
          {result.tunog_tao_score !== null && <ScoreChip score={result.tunog_tao_score} />}
        </div>
        {result.feedback && <p className="mt-1">{result.feedback}</p>}
        {!result.is_correct && result.correct_answer && <p className="mt-1"><span className="font-bold">Answer:</span> {result.correct_answer}</p>}
        {result.explanation && <p className="mt-1 text-sm opacity-90">{result.explanation}</p>}
      </div>
      {(result.textbook || result.totoo) && (
        <div className="grid grid-cols-2 overflow-hidden rounded-2xl border-2 border-stone-200 bg-white" aria-label="Textbook vs Totoo">
          <div className="bg-stone-50 p-3">
            <p className="text-xs font-semibold uppercase text-stone-400">📕 Textbook</p>
            <p className="text-stone-500">{result.textbook ?? "—"}</p>
          </div>
          <div className="p-3">
            <p className="text-xs font-semibold uppercase text-emerald-600">🗣️ Totoo</p>
            <p className="font-bold">{result.totoo ?? "—"}</p>
          </div>
        </div>
      )}
    </div>
  );
}
