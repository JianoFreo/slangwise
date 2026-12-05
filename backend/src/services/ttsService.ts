/**
 * Starts the local voice service (tts/server.py, Meta MMS-TTS) alongside the backend, so one
 * `npm run dev` gives working Filipino audio. Skipped when the service is already running, when
 * TTS_URL points at another machine, when TTS_AUTOSTART=0, or when tts/.venv is missing.
 */
import { spawn, type ChildProcess } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { ENV } from "../config/env.js";

// src/services and dist/services both sit three levels below the repo root
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const SCRIPT = path.join(ROOT, "tts", "server.py");
const PYTHON = process.platform === "win32"
  ? path.join(ROOT, "tts", ".venv", "Scripts", "python.exe")
  : path.join(ROOT, "tts", ".venv", "bin", "python");

let child: ChildProcess | null = null;
// false once we know there is no voice service to call (local URL, nothing running, nothing to start: e.g. on Render)
let available = true;
export const voiceServiceAvailable = () => available;

const isLocal = (url: string) => /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(url);

async function reachable() {
  try {
    const r = await fetch(ENV.TTS_URL, { signal: AbortSignal.timeout(1500) });
    return r.ok;
  } catch {
    return false;
  }
}

export async function startTtsService() {
  if (!ENV.TTS_AUTOSTART || !isLocal(ENV.TTS_URL)) return;
  if (await reachable()) {
    console.log(`Voice: using the TTS service already running at ${ENV.TTS_URL}`);
    return;
  }
  if (!fs.existsSync(PYTHON) || !fs.existsSync(SCRIPT)) {
    available = false;
    console.log("Voice: no TTS service here (tts/.venv not set up), so audio uses the browser voice. Set TTS_URL to a hosted voice service to change that.");
    return;
  }
  console.log("Voice: starting the Filipino TTS service (first start can take a minute)...");
  // PORT must come from TTS_URL: the backend's own PORT would otherwise be inherited
  const port = new URL(ENV.TTS_URL).port || "5100";
  child = spawn(PYTHON, [SCRIPT], {
    cwd: ROOT, stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, PYTHONUNBUFFERED: "1", HOST: "127.0.0.1", PORT: port, TTS_TOKEN: ENV.TTS_TOKEN },
  });
  const relay = (data: Buffer) => {
    for (const line of data.toString().split(/\r?\n/)) {
      // skip progress bars and library warnings; keep real messages
      if (line.trim() && !/Loading weights|it\/s\]|Warning|warn\(/.test(line)) console.log(`[tts] ${line.trim()}`);
    }
  };
  child.stdout?.on("data", relay);
  child.stderr?.on("data", relay);
  child.on("exit", (code, signal) => {
    if (child && code !== 0 && signal !== "SIGTERM") console.warn(`Voice: TTS service stopped (${signal ?? `exit ${code}`}); audio falls back to the browser voice`);
    child = null;
  });
}

export function stopTtsService() {
  if (!child) return;
  const c = child;
  child = null;
  c.kill();
}

// make sure the Python process never outlives the backend
process.on("exit", stopTtsService);
