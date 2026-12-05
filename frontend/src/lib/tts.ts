import { api } from "./axios";

/*
 * Voice priority:
 *  1. SapinSapin Filipino voice, in the browser (free, no key; first use downloads the model once, then it's cached)
 *  2. server voice (ElevenLabs if a key is set, or the local MMS service)
 *  3. the browser's built-in voice
 */
// SapinSapin's ONNX export currently fails in Transformers.js (missing merged decoder, stop-token issue): off until fixed.
const SAPINSAPIN_IN_BROWSER = false;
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
export function warmUpVoice() {
  if (!SAPINSAPIN_IN_BROWSER) return;
  try { getWorker().postMessage({ warm: true }); } catch { /* workers unsupported */ }
}

function synthInBrowser(text: string) {
  return new Promise<{ audio: Float32Array; rate: number }>((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    getWorker().postMessage({ id, text });
    setTimeout(() => { if (pending.delete(id)) reject(new Error("voice timeout")); }, 120_000);
  });
}

function stop() {
  try { currentSource?.stop(); } catch { /* already stopped */ }
  currentAudio?.pause();
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

function browserVoice(text: string, languageCode: string) {
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.voice = window.speechSynthesis.getVoices().find((v) => v.lang.startsWith("fil") || v.lang.startsWith("tl")) ?? null;
  u.lang = languageCode === "ceb" ? "ceb-PH" : "fil-PH";
  u.rate = 0.9;
  window.speechSynthesis.speak(u);
}

export async function speakNatural(text: string, languageCode = "tl-taglish") {
  stop();
  if (SAPINSAPIN_IN_BROWSER) try {
    const { audio, rate } = await synthInBrowser(text);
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
    console.warn("SapinSapin voice unavailable, trying server voice:", e);
  }
  try {
    const r = await api.post("/api/learner/tts", { text, language_code: languageCode }, { responseType: "blob" });
    const url = URL.createObjectURL(r.data as Blob);
    currentAudio = new Audio(url);
    currentAudio.onended = () => URL.revokeObjectURL(url);
    await currentAudio.play();
  } catch {
    browserVoice(text, languageCode);
  }
}
