import dotenv from "dotenv";
dotenv.config();

const required = (key: string): string => {
  const v = process.env[key];
  if (!v) throw new Error(`Missing required env var: ${key}`);
  return v;
};

// AI provider: Claude when a real Claude key is set, else Google Gemini (free tier) when GEMINI_API_KEY is set,
// else a local Ollama model (no key, development only). AI_PROVIDER overrides the choice.
const anthropicKey = process.env.ANTHROPIC_API_KEY ?? "";
const hasAnthropicKey = /^sk-ant-.{20,}/.test(anthropicKey);
const geminiKey = process.env.GEMINI_API_KEY ?? "";
const PROVIDERS = ["anthropic", "gemini", "ollama"] as const;
const AI_PROVIDER = (process.env.AI_PROVIDER ?? (hasAnthropicKey ? "anthropic" : geminiKey ? "gemini" : "ollama")) as (typeof PROVIDERS)[number];
if (!PROVIDERS.includes(AI_PROVIDER)) throw new Error("AI_PROVIDER must be anthropic, gemini or ollama");
if (AI_PROVIDER === "anthropic" && !anthropicKey) throw new Error("Missing required env var: ANTHROPIC_API_KEY (or set GEMINI_API_KEY)");
if (AI_PROVIDER === "gemini" && !geminiKey) throw new Error("Missing required env var: GEMINI_API_KEY (get a free key at aistudio.google.com)");

export const ENV = {
  PORT: Number(process.env.PORT ?? 5000),
  NODE_ENV: process.env.NODE_ENV ?? "production",
  DATABASE_URL: required("DATABASE_URL"),
  JWT_SECRET: required("JWT_SECRET"),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN ?? "1d",
  AI_PROVIDER,
  ANTHROPIC_API_KEY: anthropicKey,
  GEMINI_API_KEY: geminiKey,
  // "-latest" aliases follow Google's renames (gemini-2.5-flash was retired for new keys). Flash-Lite answers in
  // ~3 s on the free tier with good Taglish; full Flash took 40-50 s there because it thinks first.
  GEMINI_MODEL: process.env.GEMINI_MODEL ?? "gemini-flash-lite-latest",
  GEMINI_FAST_MODEL: process.env.GEMINI_FAST_MODEL ?? process.env.GEMINI_MODEL ?? "gemini-flash-lite-latest",
  // tried in order when the main model is overloaded (503) or out of free quota (429); comma separated, empty = none
  GEMINI_FALLBACK_MODELS: (process.env.GEMINI_FALLBACK_MODELS ?? "gemini-3.5-flash,gemini-3.5-flash-lite")
    .split(",").map((s) => s.trim()).filter(Boolean),
  OLLAMA_URL: (process.env.OLLAMA_URL ?? "http://localhost:11434").replace(/\/$/, ""),
  OLLAMA_MODEL: process.env.OLLAMA_MODEL ?? "qwen2.5-coder:7b",
  OLLAMA_FAST_MODEL: process.env.OLLAMA_FAST_MODEL ?? process.env.OLLAMA_MODEL ?? "qwen2.5-coder:7b",
  OLLAMA_TIMEOUT_MS: Number(process.env.OLLAMA_TIMEOUT_MS ?? 180_000),
  // embeddings always come from Ollama (bge-m3: multilingual, 1024 dims); empty = trigram-only retrieval
  // without Ollama (Claude/Gemini, e.g. on Render) it defaults to off unless EMBED_MODEL is set explicitly
  EMBED_MODEL: process.env.EMBED_MODEL ?? (AI_PROVIDER === "ollama" ? "bge-m3" : ""),
  // text-to-speech: ElevenLabs when a key is set, else the local MMS service, else the browser voice
  ELEVENLABS_API_KEY: process.env.ELEVENLABS_API_KEY ?? "",
  ELEVENLABS_VOICE_ID: process.env.ELEVENLABS_VOICE_ID ?? "",
  TTS_URL: (process.env.TTS_URL ?? "http://localhost:5100").replace(/\/$/, ""),
  // SapinSapin's ONNX voice currently produces a buzz, so it is off unless SAPINSAPIN_TTS=1
  SAPINSAPIN_TTS: process.env.SAPINSAPIN_TTS === "1",
  // start tts/server.py together with the backend (set TTS_AUTOSTART=0 to run it yourself)
  TTS_AUTOSTART: process.env.TTS_AUTOSTART !== "0",
  // shared secret for a hosted voice service (e.g. a Hugging Face Space); sent as X-TTS-Token
  TTS_TOKEN: process.env.TTS_TOKEN ?? "",
  AI_MODEL: process.env.AI_MODEL ?? "claude-sonnet-5-5",
  AI_FAST_MODEL: process.env.AI_FAST_MODEL ?? "claude-haiku-5-5",
  AI_DAILY_LIMIT: Number(process.env.AI_DAILY_LIMIT ?? 60),
  // OAuth web client id from Google Cloud Console; empty = "Sign in with Google" is off
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID ?? "",
  // comma separated; empty = same-origin only (monolith)
  CORS_ORIGIN: (process.env.CORS_ORIGIN ?? "").split(",").map((s) => s.trim()).filter(Boolean),
};
