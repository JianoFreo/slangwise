/**
 * SapinSapin's open-source Filipino voice (sapinsapin/speecht5_tts-fsc-ONNX, MIT), run on the server with ONNX Runtime.
 * Model files (~380 MB) download once into backend/.cache/sapinsapin on first use.
 * The fine-tune's stop-token head fires too early, so we generate for a length estimated from the text instead.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
// The heavy runtimes load only when SapinSapin is switched on (SAPINSAPIN_TTS=1), so a
// deployment that doesn't use it (e.g. Render's 512 MB free plan) never pays for them.
import type * as Ort from "onnxruntime-node";
import type { PreTrainedTokenizer } from "@huggingface/transformers";
let ort: typeof Ort;

const REPO = "https://huggingface.co/sapinsapin/speecht5_tts-fsc-ONNX/resolve/main/onnx/";
const SPEAKER_URL = "https://huggingface.co/datasets/Xenova/transformers.js-docs/resolve/main/speaker_embeddings.bin";
const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../.cache/sapinsapin");
const FILES = { encoder: "encoder_model_quantized.onnx", decoder: "decoder_model.onnx", vocoder: "decoder_postnet_and_vocoder.onnx" };
const SAMPLE_RATE = 16000;

interface Model { enc: Ort.InferenceSession; dec: Ort.InferenceSession; voc: Ort.InferenceSession; tok: PreTrainedTokenizer; spk: Float32Array }
let model: Promise<Model> | null = null;

async function download(url: string, file: string) {
  const p = path.join(DIR, file);
  if (fs.existsSync(p)) return p;
  console.log(`SapinSapin TTS: downloading ${file}...`);
  const r = await fetch(url);
  if (!r.ok) throw new Error(`download failed ${r.status}: ${url}`);
  fs.writeFileSync(p + ".part", Buffer.from(await r.arrayBuffer()));
  fs.renameSync(p + ".part", p);
  return p;
}

function load(): Promise<Model> {
  model ??= (async () => {
    const mod = await import("onnxruntime-node"); // CommonJS package: the API may sit on .default
    ort = (mod.default ?? mod) as unknown as typeof Ort;
    const { AutoTokenizer } = await import("@huggingface/transformers");
    fs.mkdirSync(DIR, { recursive: true });
    const [e, d, v, s] = await Promise.all([
      download(REPO + FILES.encoder, FILES.encoder), download(REPO + FILES.decoder, FILES.decoder),
      download(REPO + FILES.vocoder, FILES.vocoder), download(SPEAKER_URL, "speaker_embeddings.bin"),
    ]);
    const [enc, dec, voc, tok] = await Promise.all([
      ort.InferenceSession.create(e), ort.InferenceSession.create(d), ort.InferenceSession.create(v),
      AutoTokenizer.from_pretrained("sapinsapin/speecht5_tts-fsc-ONNX"),
    ]);
    const buf = fs.readFileSync(s);
    const spk = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    console.log("SapinSapin TTS ready");
    return { enc, dec, voc, tok, spk };
  })();
  model.catch(() => { model = null; }); // retry the download next time
  return model;
}

/** Start loading in the background (server start). */
export function warmUpSapinsapin() { load().catch((e) => console.warn("SapinSapin TTS unavailable:", e instanceof Error ? e.message : e)); }

async function sentence(m: Model, text: string): Promise<Float32Array> {
  const ids = m.tok(text).input_ids;
  const e = await m.enc.run({ input_ids: new ort.Tensor("int64", BigInt64Array.from(ids.data as ArrayLike<bigint>, (x) => BigInt(x)), ids.dims) });
  const spk = new ort.Tensor("float32", m.spk, [1, 512]);
  let seq: Ort.Tensor = new ort.Tensor("float32", new Float32Array(80), [1, 1, 80]);
  const steps = Math.min(Math.ceil(ids.dims[1] * 2.4), 400); // ~2 frames per step
  const frames: Float32Array[] = [];
  for (let i = 0; i < steps; i++) {
    const o = await m.dec.run({ speaker_embeddings: spk, encoder_hidden_states: e.encoder_outputs, encoder_attention_mask: e.encoder_attention_mask, output_sequence: seq });
    seq = o.output_sequence_out;
    frames.push(o.spectrum.data as Float32Array);
  }
  const n = frames.reduce((a, f) => a + f.length, 0) / 80;
  const spec = new Float32Array(n * 80);
  let off = 0;
  for (const f of frames) { spec.set(f, off); off += f.length; }
  const w = await m.voc.run({ spectrogram: new ort.Tensor("float32", spec, [n, 80]) });
  return w.waveform.data as Float32Array;
}

/** The model's raw output peaks at ~3% of full scale (practically inaudible): scale it up to ~90%. */
function normalize(samples: Float32Array) {
  let peak = 0;
  for (const v of samples) peak = Math.max(peak, Math.abs(v));
  if (peak < 1e-4) return samples; // silence: nothing to amplify
  const gain = Math.min(0.9 / peak, 40); // cap so near-silent noise isn't blown up
  return samples.map((v) => v * gain);
}

function wav(raw: Float32Array) {
  const samples = normalize(raw);
  const pcm = Buffer.alloc(samples.length * 2);
  samples.forEach((v, i) => pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2));
  const h = Buffer.alloc(44);
  h.write("RIFF"); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVEfmt ", 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SAMPLE_RATE, 24); h.writeUInt32LE(SAMPLE_RATE * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

/** Text -> WAV. Long text is spoken sentence by sentence with a short pause between. */
export async function sapinsapinSpeak(text: string): Promise<Buffer> {
  const m = await load();
  const parts = (text.replace(/[^\p{L}\p{N}\s.,!?'-]/gu, " ").replace(/\s+/g, " ").trim().match(/[^.!?]+[.!?]*/g) ?? [])
    .map((s) => s.trim()).filter(Boolean).slice(0, 8);
  const pause = new Float32Array(SAMPLE_RATE * 0.15);
  const chunks: Float32Array[] = [];
  for (const p of parts) chunks.push(await sentence(m, p), pause);
  const out = new Float32Array(chunks.reduce((a, c) => a + c.length, 0));
  let o = 0;
  for (const c of chunks) { out.set(c, o); o += c.length; }
  return wav(out);
}
