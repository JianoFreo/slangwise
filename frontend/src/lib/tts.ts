import { api } from "./axios";

let current: HTMLAudioElement | null = null;

function browserVoice(text: string, languageCode: string) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  u.voice = voices.find((v) => v.lang.startsWith("fil") || v.lang.startsWith("tl")) ?? null;
  u.lang = languageCode === "ceb" ? "ceb-PH" : "fil-PH";
  u.rate = 0.9;
  window.speechSynthesis.speak(u);
}

/** Natural Filipino voice from the server (ElevenLabs or local MMS); falls back to the browser voice. */
export async function speakNatural(text: string, languageCode = "tl-taglish") {
  current?.pause();
  try {
    const r = await api.post("/api/learner/tts", { text, language_code: languageCode }, { responseType: "blob" });
    const url = URL.createObjectURL(r.data as Blob);
    current = new Audio(url);
    current.onended = () => URL.revokeObjectURL(url);
    await current.play();
  } catch {
    browserVoice(text, languageCode);
  }
}
