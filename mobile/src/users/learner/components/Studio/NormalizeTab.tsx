import { useState } from "react";
import { View } from "react-native";
import { SearchCode } from "lucide-react-native";
import type { NormalizeResult } from "@/interface";
import { Button, Card, ErrorNote, Pill, T, Textarea } from "@/components/ui";
import { color } from "@/theme/tokens";
import { Thinking, useAi } from "./shared";

/** Decoder: cryptic text message in, plain version out. */
export default function NormalizeTab() {
  const [text, setText] = useState("");
  const n = useAi<NormalizeResult>();
  return (
    <View style={{ gap: 16 }}>
      <Card style={{ gap: 12 }}>
        <T variant="small">Got a cryptic text message? Paste it and get the plain version.</T>
        <Textarea accessibilityLabel="Message to decode" value={text} onChangeText={setText} placeholder="d na q ppnta, pgod n tlga aq" maxLength={1000} />
        <Button size="lg" loading={n.loading} disabled={!text.trim()} icon={(p) => <SearchCode {...p} />} onPress={() => n.run("/api/learner/ai/normalize", { text })}>Decode</Button>
      </Card>
      <ErrorNote message={n.error} />
      {n.loading && <Thinking>Decoding</Thinking>}
      {!n.loading && n.data && (
        <Card style={{ gap: 10 }}>
          <Pill tone="brand">{n.data.detected_language}</Pill>
          <T variant="h2" selectable>{n.data.standard_form}</T>
          <T tone={color.stone600}>“{n.data.meaning_en}”</T>
          {n.data.tokens.length > 0 && (
            <View style={{ marginTop: 4 }}>
              <View style={{ flexDirection: "row", paddingVertical: 4 }}>
                {["Typed", "Means", "Note"].map((h) => <T key={h} variant="xs" weight="medium" style={{ flex: 1 }}>{h}</T>)}
              </View>
              {n.data.tokens.map((t, i) => (
                <View key={i} style={{ flexDirection: "row", gap: 6, paddingVertical: 8, borderTopWidth: 1, borderTopColor: color.stone100 }}>
                  <T variant="small" weight="bold" style={{ flex: 1, fontFamily: "monospace" }}>{t.original}</T>
                  <T variant="small" weight="bold" tone={color.ink} style={{ flex: 1 }}>{t.normalized}</T>
                  <T variant="small" style={{ flex: 1 }}>{t.note}</T>
                </View>
              ))}
            </View>
          )}
        </Card>
      )}
    </View>
  );
}
