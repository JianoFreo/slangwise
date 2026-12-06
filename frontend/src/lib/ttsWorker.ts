/// <reference lib="webworker" />
// Meta's MMS Filipino voices (Tagalog, Cebuano), converted for the browser by tts/convert_browser_voices.py and
// served from public/voices/ by the static site. They run on the learner's own device: no server needed.
import { env, pipeline, type TextToAudioPipeline } from "@huggingface/transformers";

env.allowRemoteModels = false; // only our own bundled voices
env.allowLocalModels = true;
env.localModelPath = `${import.meta.env.BASE_URL}voices/`; // respects VITE_BASE_PATH (e.g. GitHub Pages); a path, not a full URL: Transformers.js skips local files given as http(s) URLs

export type Voice = "tgl" | "ceb";
const loaded = new Map<Voice, Promise<TextToAudioPipeline>>();

function load(voice: Voice) {
  let p = loaded.get(voice);
  if (!p) {
    p = pipeline("text-to-speech", voice, { dtype: "q8" }) as Promise<TextToAudioPipeline>;
    p.catch(() => loaded.delete(voice)); // allow a retry after a failed download
    loaded.set(voice, p);
  }
  return p;
}

// The voice spells words letter by letter: keep letters, digits and punctuation, and read long text sentence by sentence.
const chunks = (text: string) =>
  (text.replace(/[^\p{L}\p{N}\s.,!?'-]/gu, " ").replace(/\s+/g, " ").trim().match(/[^.!?]+[.!?]*/g) ?? []).map((s) => s.trim()).filter(Boolean);

self.onmessage = async (e: MessageEvent<{ id: number; text: string; voice: Voice } | { warm: Voice }>) => {
  if ("warm" in e.data) { load(e.data.warm).catch(() => {}); return; }
  const { id, text, voice } = e.data;
  try {
    const pipe = await load(voice);
    const parts: Float32Array[] = [];
    let rate = 16000;
    for (const c of chunks(text)) {
      const out = await pipe(c);
      parts.push(out.audio as Float32Array);
      rate = out.sampling_rate;
    }
    if (!parts.length) throw new Error("nothing to say");
    const gap = new Float32Array(Math.round(rate * 0.15)); // short pause between sentences
    const total = parts.reduce((n, p) => n + p.length, 0) + gap.length * (parts.length - 1);
    const audio = new Float32Array(total);
    let o = 0;
    parts.forEach((p, i) => { audio.set(p, o); o += p.length + (i < parts.length - 1 ? gap.length : 0); });
    (self as unknown as Worker).postMessage({ id, audio, rate }, [audio.buffer]);
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, error: err instanceof Error ? err.message : String(err) });
  }
};
