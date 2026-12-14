import { useState } from "react";
import { View } from "react-native";
import { Laugh } from "lucide-react-native";
import type { LaughResult } from "@/interface";
import { Button, Card, Dial, ErrorNote, Field, Input, T } from "@/components/ui";
import { color } from "@/theme/tokens";
import { CopyButton, Thinking, useAi } from "./shared";

const MOODS = ["dying of laughter", "awkward", "shy / asking a favor", "polite", "sarcastic", "kilig", "crying but funny"];

/** Translate my laugh: HAHAHA, char, lt... for the situation. */
export default function LaughTab() {
  const [context, setContext] = useState("");
  const [mood, setMood] = useState(MOODS[0]);
  const l = useAi<LaughResult>();
  return (
    <View style={{ gap: 16 }}>
      <Card style={{ gap: 14 }}>
        <Field label="What happened?"><Input value={context} onChangeText={setContext} placeholder="My tita posted our childhood photo" maxLength={500} /></Field>
        <Dial label="Mood" value={mood} onChange={setMood} items={MOODS.map((m) => ({ value: m, label: m }))} />
        <Button size="lg" loading={l.loading} disabled={!context.trim()} icon={(p) => <Laugh {...p} />} onPress={() => l.run("/api/learner/ai/laugh", { context, mood })}>Translate my laugh</Button>
      </Card>
      <ErrorNote message={l.error} />
      {l.loading && <Thinking>Thinking</Thinking>}
      {!l.loading && l.data && (
        <Card style={{ alignItems: "center", gap: 8 }}>
          <T variant="display" center selectable>{l.data.laugh}</T>
          <T tone={color.stone600} center>{l.data.meaning}</T>
          <CopyButton text={l.data.laugh} />
        </Card>
      )}
    </View>
  );
}
