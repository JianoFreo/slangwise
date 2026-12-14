import { useState } from "react";
import { Pressable } from "react-native";
import { Volume2 } from "lucide-react-native";
import { speak } from "@/lib/tts";
import { color } from "@/theme/tokens";

/** Small speaker button: reads the text aloud in a Filipino voice when the phone has one. */
export default function SpeakButton({ text, languageCode }: { text: string; languageCode?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Listen" hitSlop={6} disabled={busy}
      onPress={async () => { setBusy(true); await speak(text, languageCode); setBusy(false); }}
      style={({ pressed }) => ({ width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: pressed || busy ? color.stone100 : "transparent" })}>
      <Volume2 size={18} color={busy ? color.brand600 : color.stone500} />
    </Pressable>
  );
}
