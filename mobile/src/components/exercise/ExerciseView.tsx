import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { CheckCircle2, Volume2, XCircle } from "lucide-react-native";
import type { AttemptResult, Exercise, ExerciseContent } from "@/interface";
import { speak } from "@/lib/tts";
import { color, radius } from "@/theme/tokens";
import { Button, ScoreChip, T, Textarea } from "@/components/ui";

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

/** Stable shuffle per exercise (same as web) so option order doesn't leak the answer. */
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

/** One exercise, learner view. Port of frontend/src/components/exercise/ExerciseView.tsx. */
export default function ExerciseView({ exercise, onSubmit, result, submitting, languageCode }: {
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
  const grid = exercise.type === "fill_particle";

  return (
    <View style={{ gap: 16 }}>
      <T variant="xs" weight="semibold" tone={color.brand600} style={s.eyebrow}>{TYPE_LABEL[exercise.type] ?? exercise.type}</T>
      <T variant="h2">{exercise.prompt}</T>

      {exercise.type === "fix_the_textbook" && c.textbook && (
        <View style={s.panel}>
          <T variant="xs" weight="semibold" tone={color.stone400} style={s.eyebrow}>Textbook says</T>
          <T tone={color.stone600} style={{ fontSize: 18, lineHeight: 26 }}>{c.textbook}</T>
        </View>
      )}
      {exercise.type === "fill_particle" && c.sentence && (
        <View style={[s.panel, { alignItems: "center", paddingVertical: 20 }]}>
          <T center weight="semibold" style={{ fontSize: 22, lineHeight: 32 }}>
            {c.sentence.split("___").map((part, i, arr) => (
              <T key={i} weight="semibold" style={{ fontSize: 22, lineHeight: 32 }}>
                {part}
                {i < arr.length - 1 && <T weight="semibold" tone={choice ? color.brand700 : color.stone300} style={{ fontSize: 22, textDecorationLine: "underline" }}>{` ${choice ?? "_____"} `}</T>}
              </T>
            ))}
          </T>
        </View>
      )}
      {exercise.type === "reply_to_gc" && c.gc_messages && (
        <View accessibilityLabel="Group chat" style={[s.panel, { gap: 8, padding: 12 }]}>
          {c.gc_messages.map((m, i) => (
            <View key={i} style={s.gcBubble}>
              <T variant="xs" weight="semibold" tone={color.brand600}>{m.from}</T>
              <T>{m.text}</T>
            </View>
          ))}
        </View>
      )}
      {exercise.type === "listen_and_choose" && c.speak_text && (
        <Button variant="secondary" size="lg" icon={(p) => <Volume2 {...p} />} onPress={() => speak(c.speak_text!, languageCode)}>Play audio</Button>
      )}

      {free ? (
        <Textarea accessibilityLabel="Your answer" value={text} editable={!locked} onChangeText={setText}
          placeholder="Type it the way you'd actually say it..." maxLength={500} />
      ) : (
        <View accessibilityRole="radiogroup" style={grid ? s.grid : { gap: 10 }}>
          {options.map((o, i) => {
            const isPicked = choice === o;
            const isRight = !!result && result.correct_answer === o;
            const isWrongPick = !!result && isPicked && !result.is_correct;
            const faded = !!result && !isRight && !isWrongPick;
            return (
              <Pressable key={o} accessibilityRole="radio" accessibilityState={{ checked: isPicked, disabled: locked }} disabled={locked} onPress={() => setChoice(o)}
                style={({ pressed }) => [
                  s.option, grid && s.optionGrid,
                  !result && isPicked && s.optionPicked,
                  isRight && s.optionRight,
                  isWrongPick && s.optionWrong,
                  faded && { opacity: 0.5 },
                  pressed && !locked && { transform: [{ scale: 0.98 }] },
                ]}>
                <View style={[s.key, isRight ? s.keyRight : isWrongPick ? s.keyWrong : isPicked ? s.keyPicked : null]}>
                  <T variant="xs" weight="semibold" tone={isRight || isWrongPick || isPicked ? color.white : color.stone400}>{i + 1}</T>
                </View>
                <T weight="medium" style={{ flex: 1 }}>{o}</T>
                {isRight && <CheckCircle2 size={20} color={color.emerald600} />}
                {isWrongPick && <XCircle size={20} color={color.rose500} />}
              </Pressable>
            );
          })}
        </View>
      )}

      {!result && (
        <Button size="lg" disabled={!answer} loading={submitting} onPress={() => answer && onSubmit(answer)}>Check answer</Button>
      )}
      {result && <FeedbackPanel result={result} />}
    </View>
  );
}

export function FeedbackPanel({ result }: { result: AttemptResult }) {
  const ok = result.is_correct;
  const fg = ok ? color.emerald900 : color.rose900;
  return (
    <View style={{ gap: 12 }}>
      <View style={[s.feedback, ok ? s.fbOk : s.fbBad]}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            {ok ? <CheckCircle2 size={20} color={color.emerald600} /> : <XCircle size={20} color={color.rose500} />}
            <T variant="title" tone={fg}>{ok ? "Correct" : "Not quite"}</T>
          </View>
          {result.tunog_tao_score !== null && <ScoreChip score={result.tunog_tao_score} />}
        </View>
        {result.feedback && <T tone={fg}>{result.feedback}</T>}
        {!ok && result.correct_answer && <T tone={fg}><T weight="semibold" tone={fg}>Answer: </T>{result.correct_answer}</T>}
        {result.explanation && <T variant="small" tone={fg}>{result.explanation}</T>}
      </View>
      {(result.textbook || result.totoo) && (
        <View accessibilityLabel="Textbook versus natural" style={s.compare}>
          <View style={[s.compareCell, { backgroundColor: color.stone50 }]}>
            <T variant="xs" weight="medium" tone={color.stone400}>Textbook</T>
            <T tone={color.stone500}>{result.textbook ?? "-"}</T>
          </View>
          <View style={s.compareCell}>
            <T variant="xs" weight="medium" tone={color.emerald700}>How people say it</T>
            <T weight="semibold">{result.totoo ?? "-"}</T>
          </View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  eyebrow: { textTransform: "uppercase", letterSpacing: 0.6 },
  panel: { borderRadius: radius.lg, backgroundColor: color.stone50, borderWidth: 1, borderColor: color.stone200, padding: 16, gap: 4 },
  gcBubble: { maxWidth: "88%", alignSelf: "flex-start", backgroundColor: color.white, borderRadius: radius.lg, borderTopLeftRadius: 4, paddingHorizontal: 14, paddingVertical: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  option: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, borderRadius: radius.md, borderWidth: 1, borderColor: color.stone200, backgroundColor: color.white, paddingHorizontal: 14, paddingVertical: 12 },
  optionGrid: { flexBasis: "47%", flexGrow: 1 },
  optionPicked: { borderColor: color.brand500, backgroundColor: color.brand50, borderWidth: 2 },
  optionRight: { borderColor: color.emerald500, backgroundColor: color.emerald50, borderWidth: 2 },
  optionWrong: { borderColor: color.rose400, backgroundColor: color.rose50 },
  key: { width: 24, height: 24, borderRadius: 6, borderWidth: 1, borderColor: color.stone200, alignItems: "center", justifyContent: "center" },
  keyPicked: { backgroundColor: color.brand600, borderColor: color.brand600 },
  keyRight: { backgroundColor: color.emerald500, borderColor: color.emerald500 },
  keyWrong: { backgroundColor: color.rose400, borderColor: color.rose400 },
  feedback: { borderRadius: radius.lg, padding: 16, gap: 6, borderWidth: 1 },
  fbOk: { backgroundColor: color.emerald50, borderColor: color.emerald200 },
  fbBad: { backgroundColor: color.rose50, borderColor: color.rose200 },
  compare: { flexDirection: "row", borderRadius: radius.lg, borderWidth: 1, borderColor: color.stone200, backgroundColor: color.white, overflow: "hidden" },
  compareCell: { flex: 1, padding: 12, gap: 2 },
});
