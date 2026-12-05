/// <reference lib="webworker" />
// SapinSapin's open-source Filipino voice (SpeechT5 fine-tuned on Tagalog/Taglish, MIT), running in the browser.
import { pipeline, type TextToAudioPipeline } from "@huggingface/transformers";

const MODEL = "sapinsapin/speecht5_tts-fsc-ONNX";
const SPEAKER = "https://huggingface.co/datasets/Xenova/transformers.js-docs/resolve/main/speaker_embeddings.bin";
let tts: Promise<TextToAudioPipeline> | null = null;

function load() {
  tts ??= (async () => {
    const webgpu = "gpu" in navigator && !!(await (navigator as unknown as { gpu: { requestAdapter(): Promise<unknown> } }).gpu.requestAdapter().catch(() => null));
    return (await pipeline("text-to-speech", MODEL, webgpu ? { device: "webgpu", dtype: "fp32" } : { dtype: "q8" })) as TextToAudioPipeline;
  })();
  return tts;
}

// SpeechT5 works best on short sentences: speak long text sentence by sentence and join the audio.
const chunks = (text: string) =>
  (text.replace(/[^\p{L}\p{N}\s.,!?'-]/gu, " ").replace(/\s+/g, " ").trim().match(/[^.!?]+[.!?]*/g) ?? []).map((s) => s.trim()).filter(Boolean);

self.onmessage = async (e: MessageEvent<{ id: number; text: string } | { warm: true }>) => {
  if ("warm" in e.data) { load().catch(() => {}); return; }
  const { id, text } = e.data;
  try {
    const pipe = await load();
    const parts: Float32Array[] = [];
    let rate = 16000;
    for (const c of chunks(text)) {
      const out = await pipe(c, { speaker_embeddings: SPEAKER });
      parts.push(out.audio as Float32Array);
      rate = out.sampling_rate;
    }
    const total = parts.reduce((n, p) => n + p.length, 0);
    const audio = new Float32Array(total);
    let o = 0;
    for (const p of parts) { audio.set(p, o); o += p.length; }
    (self as unknown as Worker).postMessage({ id, audio, rate }, [audio.buffer]);
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, error: err instanceof Error ? err.message : String(err) });
  }
};
