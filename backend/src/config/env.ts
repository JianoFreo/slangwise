import dotenv from "dotenv";
dotenv.config();

const required = (key: string): string => {
  const v = process.env[key];
  if (!v) throw new Error(`Missing required env var: ${key}`);
  return v;
};

// AI runs on Claude when a real key is set, otherwise on a local Ollama model (no key needed).
const anthropicKey = process.env.ANTHROPIC_API_KEY ?? "";
const hasAnthropicKey = /^sk-ant-.{20,}/.test(anthropicKey);
const AI_PROVIDER = (process.env.AI_PROVIDER ?? (hasAnthropicKey ? "anthropic" : "ollama")) as "anthropic" | "ollama";
if (AI_PROVIDER !== "anthropic" && AI_PROVIDER !== "ollama") throw new Error("AI_PROVIDER must be anthropic or ollama");
if (AI_PROVIDER === "anthropic" && !anthropicKey) throw new Error("Missing required env var: ANTHROPIC_API_KEY (or set AI_PROVIDER=ollama)");

export const ENV = {
  PORT: Number(process.env.PORT ?? 5000),
  NODE_ENV: process.env.NODE_ENV ?? "production",
  DATABASE_URL: required("DATABASE_URL"),
  JWT_SECRET: required("JWT_SECRET"),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN ?? "1d",
  AI_PROVIDER,
  ANTHROPIC_API_KEY: anthropicKey,
  OLLAMA_URL: (process.env.OLLAMA_URL ?? "http://localhost:11434").replace(/\/$/, ""),
  OLLAMA_MODEL: process.env.OLLAMA_MODEL ?? "qwen2.5-coder:7b",
  OLLAMA_FAST_MODEL: process.env.OLLAMA_FAST_MODEL ?? process.env.OLLAMA_MODEL ?? "qwen2.5-coder:7b",
  OLLAMA_TIMEOUT_MS: Number(process.env.OLLAMA_TIMEOUT_MS ?? 180_000),
  // embeddings always come from Ollama (bge-m3: multilingual, 1024 dims); empty = trigram-only retrieval
  EMBED_MODEL: process.env.EMBED_MODEL ?? "bge-m3",
  // text-to-speech: ElevenLabs when a key is set, else the local MMS service, else the browser voice
  ELEVENLABS_API_KEY: process.env.ELEVENLABS_API_KEY ?? "",
  ELEVENLABS_VOICE_ID: process.env.ELEVENLABS_VOICE_ID ?? "",
  TTS_URL: (process.env.TTS_URL ?? "http://localhost:5100").replace(/\/$/, ""),
  // SapinSapin's ONNX voice currently produces a buzz, so it is off unless SAPINSAPIN_TTS=1
  SAPINSAPIN_TTS: process.env.SAPINSAPIN_TTS === "1",
  // start tts/server.py together with the backend (set TTS_AUTOSTART=0 to run it yourself)
  TTS_AUTOSTART: process.env.TTS_AUTOSTART !== "0",
  AI_MODEL: process.env.AI_MODEL ?? "claude-sonnet-5-5",
  AI_FAST_MODEL: process.env.AI_FAST_MODEL ?? "claude-haiku-5-5",
  AI_DAILY_LIMIT: Number(process.env.AI_DAILY_LIMIT ?? 60),
  // comma separated; empty = same-origin only (monolith)
  CORS_ORIGIN: (process.env.CORS_ORIGIN ?? "").split(",").map((s) => s.trim()).filter(Boolean),
};
