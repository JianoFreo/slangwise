import { api } from "./axios";
import { toast } from "../components/ui";

/*
 * Voice priority:
 *  1. Filipino voice in the browser (Meta MMS Tagalog/Cebuano from public/voices/, free, no server;
 *     first use downloads ~38 MB once, then the browser caches it)
 *  2. server voice (ElevenLabs if a key is set, or the local MMS service)
 *  3. the browser's built-in voice
 */
type Voice = "tgl" | "ceb";
const voiceFor = (languageCode: string): Voice => (languageCode === "ceb" ? "ceb" : "tgl");
let worker: Worker | null = null;
let nextId = 0;
const pending = new Map<number, { resolve: (v: { audio: Float32Array; rate: number }) => void; reject: (e: Error) => void }>();
let ctx: AudioContext | null = null;
let currentSource: AudioBufferSourceNode | null = null;
let currentAudio: HTMLAudioElement | null = null;

function getWorker() {
  if (!worker) {
    worker = new Worker(new URL("./ttsWorker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<{ id: number; audio?: Float32Array; rate?: number; error?: string }>) => {
      const p = pending.get(e.data.id);
      if (!p) return;
      pending.delete(e.data.id);
      if (e.data.error || !e.data.audio) p.reject(new Error(e.data.error ?? "no audio"));
      else p.resolve({ audio: e.data.audio, rate: e.data.rate ?? 16000 });
    };
  }
  return worker;
}

/** Start downloading the voice model in the background (call when a page with audio opens). */
export function warmUpVoice(languageCode = "tl-taglish") {
  try { getWorker().postMessage({ warm: voiceFor(languageCode) }); } catch { /* workers unsupported */ }
}

function synthInBrowser(text: string, languageCode: string) {
  return new Promise<{ audio: Float32Array; rate: number }>((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    getWorker().postMessage({ id, text, voice: voiceFor(languageCode) });
    setTimeout(() => { if (pending.delete(id)) reject(new Error("voice timeout")); }, 120_000);
  });
}

function stop() {
  try { currentSource?.stop(); } catch { /* already stopped */ }
  currentAudio?.pause();
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

/** Voices load asynchronously in Chrome: wait briefly for the list on first use. */
function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  const now = window.speechSynthesis.getVoices();
  if (now.length) return Promise.resolve(now);
  return new Promise((resolve) => {
    const done = () => resolve(window.speechSynthesis.getVoices());
    window.speechSynthesis.addEventListener("voiceschanged", done, { once: true });
    setTimeout(done, 1500);
  });
}

/**
 * Last resort: the browser's own voice. Most Windows machines have no Filipino voice, and asking for
 * fil-PH without one can stay silent, so fall back to a close-sounding installed voice instead.
 */
async function browserVoice(text: string, languageCode: string): Promise<boolean> {
  if (!("speechSynthesis" in window)) return false;
  const voices = await loadVoices();
  const voice = voices.find((v) => /^(fil|tl)/i.test(v.lang))
    ?? (languageCode === "ceb" ? voices.find((v) => /^ceb/i.test(v.lang)) : undefined)
    ?? voices.find((v) => /^(id|ms)/i.test(v.lang)) // Indonesian/Malay read Filipino spelling closely
    ?? voices.find((v) => v.default) ?? voices[0];
  if (!voice) return false;
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = 0.9;
  return new Promise((resolve) => {
    u.onend = () => resolve(true);
    u.onerror = () => resolve(false);
    window.speechSynthesis.speak(u);
  });
}

export async function speakNatural(text: string, languageCode = "tl-taglish") {
  stop();
  try {
    const { audio, rate } = await synthInBrowser(text, languageCode);
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") await ctx.resume();
    const buf = ctx.createBuffer(1, audio.length, rate);
    buf.copyToChannel(audio as Float32Array<ArrayBuffer>, 0);
    currentSource = ctx.createBufferSource();
    currentSource.buffer = buf;
    currentSource.connect(ctx.destination);
    currentSource.start();
    await new Promise((r) => { currentSource!.onended = r; });
    return;
  } catch (e) {
    console.warn("Browser Filipino voice unavailable, trying server voice:", e);
  }
  try {
    const r = await api.post("/api/learner/tts", { text, language_code: languageCode }, { responseType: "blob" });
    const url = URL.createObjectURL(r.data as Blob);
    currentAudio = new Audio(url);
    currentAudio.onended = () => URL.revokeObjectURL(url);
    await currentAudio.play();
  } catch (e) {
    console.warn("Server voice unavailable, using the browser voice:", e);
    if (!(await browserVoice(text, languageCode))) {
      toast.error("Couldn't play audio. Is the backend running? Check your volume too.");
    }
  }
}
