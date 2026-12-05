import { ENV } from "../config/env.js";
import { sapinsapinSpeak } from "./sapinsapinTts.js";
import { voiceServiceAvailable } from "./ttsService.js";

/** Dataset language -> MMS voice. Taglish/Tagalog use the Tagalog voice (English words get a natural Filipino accent). */
const MMS: Record<string, string> = { "tl-taglish": "tgl", "tl-casual": "tgl", "fil-formal": "tgl", ceb: "ceb", ilo: "ilo", hil: "hil", pam: "pam", war: "war", bik: "bik" };
const cache = new Map<string, { type: string; data: Buffer }>();

/** ElevenLabs (if key) -> local MMS service -> SapinSapin (only if SAPINSAPIN_TTS=1) -> null (frontend falls back to the browser voice). */
export async function synthesize(text: string, languageCode: string): Promise<{ type: string; data: Buffer } | null> {
  const key = `${languageCode}|${text}`;
  const hit = cache.get(key);
  if (hit) return hit;
  let out: { type: string; data: Buffer } | null = null;
  if (ENV.ELEVENLABS_API_KEY) {
    try {
      const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${ENV.ELEVENLABS_VOICE_ID || "21m00Tcm4TlvDq8ikWAM"}`, {
        method: "POST", signal: AbortSignal.timeout(20_000),
        headers: { "xi-api-key": ENV.ELEVENLABS_API_KEY, "Content-Type": "application/json", Accept: "audio/mpeg" },
        body: JSON.stringify({ text, model_id: "eleven_multilingual_v2" }),
      });
      if (r.ok) out = { type: "audio/mpeg", data: Buffer.from(await r.arrayBuffer()) };
      else console.warn("ElevenLabs TTS failed", r.status);
    } catch (e) { console.warn("ElevenLabs TTS error", e); }
  }
  if (!out && voiceServiceAvailable()) {
    // Meta MMS-TTS voices (native speakers), served by tts/server.py
    try {
      const r = await fetch(`${ENV.TTS_URL}/tts`, {
        method: "POST", signal: AbortSignal.timeout(60_000),
        headers: { "Content-Type": "application/json", ...(ENV.TTS_TOKEN ? { "X-TTS-Token": ENV.TTS_TOKEN } : {}) },
        body: JSON.stringify({ text, lang: MMS[languageCode] ?? "tgl" }),
      });
      if (r.ok) out = { type: "audio/wav", data: Buffer.from(await r.arrayBuffer()) };
      else console.warn("Local TTS service failed", r.status);
    } catch { console.warn(`Local TTS service not reachable at ${ENV.TTS_URL} (run: npm run dev:tts)`); }
  }
  if (!out && ENV.SAPINSAPIN_TTS) {
    // SapinSapin's ONNX export currently outputs a flat drone instead of speech: opt-in only until it's fixed upstream
    try { out = { type: "audio/wav", data: await sapinsapinSpeak(text) }; } catch (e) { console.warn("SapinSapin TTS failed", e); }
  }
  if (out) {
    if (cache.size > 300) cache.delete(cache.keys().next().value!);
    cache.set(key, out);
  }
  return out;
}
