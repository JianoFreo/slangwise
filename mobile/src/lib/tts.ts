import * as Speech from "expo-speech";

/*
 * Voice: the phone's own speech engine. Prefer a Filipino voice; without one, Indonesian/Malay read
 * Filipino spelling closely (same fallback order as the web app's browserVoice in frontend/src/lib/tts.ts).
 */
let voiceCache: Promise<string | undefined> | null = null;

function pickVoice(languageCode: string) {
  voiceCache ??= Speech.getAvailableVoicesAsync()
    .then((voices) => {
      const by = (re: RegExp) => voices.find((v) => re.test(v.language));
      return (by(/^(fil|tl)/i) ?? (languageCode === "ceb" ? by(/^ceb/i) : undefined) ?? by(/^(id|ms)/i))?.identifier;
    })
    .catch(() => undefined);
  return voiceCache;
}

/** Speaks the text and resolves when it ends (or fails). */
export async function speak(text: string, languageCode = "tl-taglish"): Promise<void> {
  await Speech.stop();
  const voice = await pickVoice(languageCode);
  return new Promise((resolve) => {
    Speech.speak(text, {
      language: voice ? undefined : "fil-PH",
      voice,
      rate: 0.9,
      onDone: () => resolve(),
      onStopped: () => resolve(),
      onError: () => resolve(),
    });
  });
}
