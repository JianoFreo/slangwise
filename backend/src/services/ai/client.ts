import Anthropic from "@anthropic-ai/sdk";
import type { z } from "zod";
import { ENV } from "../../config/env.js";
import { sql } from "../../config/db.js";

export type AiFeature = "translate" | "detect" | "normalize" | "laugh" | "tutor" | "grade" | "authoring" | "dataset_suggest";
type Effort = "low" | "medium" | "high";

// One client for the whole app. maxRetries: 1 = retry once on 429 / 5xx / connection errors.
// Only constructed for the Anthropic provider; Ollama needs no key.
const anthropic = ENV.AI_PROVIDER === "anthropic" ? new Anthropic({ apiKey: ENV.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 60_000 }) : null;

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";

/** The model a call actually runs on, for logs and API responses (Claude ids map onto the active provider). */
export function activeModel(model?: string) {
  const fast = model === ENV.AI_FAST_MODEL;
  if (ENV.AI_PROVIDER === "gemini") return fast ? ENV.GEMINI_FAST_MODEL : ENV.GEMINI_MODEL;
  if (ENV.AI_PROVIDER === "ollama") return `ollama:${fast ? ENV.OLLAMA_FAST_MODEL : ENV.OLLAMA_MODEL}`;
  return model ?? ENV.AI_MODEL;
}

// Models that support server-side refusal fallbacks ("default" routing by refusal category).
const FALLBACK_MODELS = /^claude-(sonnet-5-5|opus-5-5|opus-5|fable-5)/;

export class AiError extends Error {
  constructor(message: string, public status: number = 502) { super(message); }
}

export interface CallOptions<T extends z.ZodType | undefined> {
  feature: AiFeature;
  userId: string | null;
  system: string;
  messages: Anthropic.MessageParam[];
  model?: string;
  maxTokens?: number;
  effort?: Effort;
  timeoutMs?: number;
  /** When set, the reply must be JSON matching this schema (validated; one repair retry). */
  json?: T;
}

async function logRequest(row: {
  userId: string | null; feature: AiFeature; model: string; input: number; output: number; latency: number; status: string; error?: string;
}) {
  try {
    await sql`INSERT INTO ai_requests (user_id, feature, model, input_tokens, output_tokens, latency_ms, status, error)
              VALUES (${row.userId}, ${row.feature}, ${row.model}, ${row.input}, ${row.output}, ${row.latency}, ${row.status}, ${row.error?.slice(0, 500) ?? null})`;
  } catch (e) {
    console.error("ai_requests log failed", e);
  }
}

const textOf = (c: Anthropic.MessageParam["content"]) =>
  typeof c === "string" ? c : c.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n");

/** Claude model ids map onto the local models: the fast tier gets OLLAMA_FAST_MODEL. */
const ollamaModel = (model?: string) => (model === ENV.AI_FAST_MODEL ? ENV.OLLAMA_FAST_MODEL : ENV.OLLAMA_MODEL);

const LOCAL_BREVITY = "\n\nBe brief: keep every list to at most 2 items and every note under 15 words.";

/** Loads the chat model into memory at startup so the first learner request isn't a cold start. */
export async function warmUpLocalModel() {
  if (ENV.AI_PROVIDER !== "ollama") return;
  try {
    await fetch(`${ENV.OLLAMA_URL}/api/generate`, {
      method: "POST", body: JSON.stringify({ model: ENV.OLLAMA_MODEL, keep_alive: "24h", options: { num_ctx: 3072 } }),
      signal: AbortSignal.timeout(120_000),
    });
    console.log(`Local AI model ${ENV.OLLAMA_MODEL} loaded`);
  } catch { console.warn("Could not preload the local AI model (is Ollama running?)"); }
}

/** One local Ollama /api/chat round trip (retries once on connection errors / 5xx); always logged. */
async function ollamaCall(opts: CallOptions<z.ZodType | undefined>, messages: Anthropic.MessageParam[], json: boolean) {
  const model = ollamaModel(opts.model);
  const started = Date.now();
  const body = JSON.stringify({
    model, stream: false, keep_alive: "24h",
    ...(json ? { format: "json" } : {}),
    // small context keeps the whole model on a 6 GB GPU; short answers keep it fast
    options: { num_predict: Math.min(opts.maxTokens ?? 400, 400), temperature: 0.5, num_ctx: 3072 },
    messages: [{ role: "system", content: opts.system + LOCAL_BREVITY }, ...messages.map((m) => ({ role: m.role, content: textOf(m.content) }))],
  });
  let lastErr = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch(`${ENV.OLLAMA_URL}/api/chat`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body,
        signal: AbortSignal.timeout(opts.timeoutMs ? Math.max(opts.timeoutMs, ENV.OLLAMA_TIMEOUT_MS) : ENV.OLLAMA_TIMEOUT_MS),
      });
      if (r.status === 404) {
        lastErr = `model ${model} not found in Ollama`;
        break;
      }
      if (!r.ok) { lastErr = `ollama ${r.status}: ${(await r.text()).slice(0, 200)}`; continue; }
      const res = (await r.json()) as { message?: { content?: string }; prompt_eval_count?: number; eval_count?: number };
      const text = (res.message?.content ?? "").trim();
      await logRequest({
        userId: opts.userId, feature: opts.feature, model: `ollama:${model}`, input: res.prompt_eval_count ?? 0,
        output: res.eval_count ?? 0, latency: Date.now() - started, status: "success",
      });
      return text;
    } catch (e) {
      lastErr = e instanceof Error ? e.message : String(e);
      if (e instanceof Error && e.name === "TimeoutError") break;
    }
  }
  await logRequest({ userId: opts.userId, feature: opts.feature, model: `ollama:${model}`, input: 0, output: 0, latency: Date.now() - started, status: "error", error: lastErr });
  if (/not found/.test(lastErr)) throw new AiError(`Local AI model "${model}" is not installed (ollama pull ${model}).`, 503);
  if (/Timeout|aborted/i.test(lastErr)) throw new AiError("Local AI took too long. Try again?", 504);
  if (/fetch failed|ECONNREFUSED/i.test(lastErr)) throw new AiError("Local AI is offline. Start Ollama and try again.", 503);
  throw new AiError("Local AI error. Try again?", 502);
}

/** Gemini statuses worth another attempt: overloaded / transient server errors, and per-model free-tier quota. */
const GEMINI_RETRYABLE = new Set([429, 500, 502, 503, 504]);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * One Google Gemini answer through its OpenAI-compatible endpoint (free tier works); every attempt is logged.
 * Google often answers 503 "high demand" for a few seconds at a time, and free-tier quotas are per model, so on a
 * retryable error we retry the model once, then move down GEMINI_FALLBACK_MODELS, all inside one time budget.
 */
async function geminiCall(opts: CallOptions<z.ZodType | undefined>, messages: Anthropic.MessageParam[], json: boolean) {
  const primary = activeModel(opts.model);
  const chain = [primary, primary, ...ENV.GEMINI_FALLBACK_MODELS.filter((m) => m !== primary)];
  const budget = opts.timeoutMs ?? 60_000;
  const t0 = Date.now();
  let last: { status: number; body: string; model: string } | null = null;

  for (let i = 0; i < chain.length; i++) {
    const model = chain[i];
    const left = budget - (Date.now() - t0);
    if (left < 3_000) break;
    if (i === 1) await sleep(800); // brief pause before retrying the same model
    const started = Date.now();
    const fail = (error: string) =>
      logRequest({ userId: opts.userId, feature: opts.feature, model, input: 0, output: 0, latency: Date.now() - started, status: "error", error });
    let r: Response;
    try {
      r = await fetch(GEMINI_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${ENV.GEMINI_API_KEY}` },
        signal: AbortSignal.timeout(left),
        body: JSON.stringify({
          model,
          // Gemini "thinks" inside this budget, so leave room beyond the answer itself
          max_tokens: Math.max(opts.maxTokens ?? 4000, 4000),
          temperature: 0.6,
          ...(json ? { response_format: { type: "json_object" } } : {}),
          messages: [{ role: "system", content: opts.system }, ...messages.map((m) => ({ role: m.role, content: textOf(m.content) }))],
        }),
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      await fail(msg);
      throw new AiError(/timeout|aborted/i.test(msg) ? "AI took too long. Try again?" : "Could not reach Gemini. Check your connection.", 504);
    }
    if (!r.ok) {
      const body = (await r.text()).slice(0, 300);
      await fail(`gemini ${r.status}: ${body}`);
      if (r.status === 400 && /API key/i.test(body) || r.status === 401 || r.status === 403) throw new AiError("AI is not configured (check GEMINI_API_KEY).", 503);
      last = { status: r.status, body, model };
      // a retired/unknown fallback is skipped; an unknown primary model is a config error worth reporting
      if (r.status === 404 && i > 1) continue;
      if (r.status === 404) {
        if (ENV.GEMINI_FALLBACK_MODELS.length) { i = 1; continue; } // skip the same-model retry, go to fallbacks
        throw new AiError(`Gemini model "${model}" not found (check GEMINI_MODEL).`, 503);
      }
      if (GEMINI_RETRYABLE.has(r.status)) continue;
      throw new AiError("AI service error. Try again?", 502);
    }
    const res = (await r.json()) as {
      choices?: { message?: { content?: string | null }; finish_reason?: string }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    const choice = res.choices?.[0];
    const text = (choice?.message?.content ?? "").trim();
    const refused = !text && /safety|content_filter/i.test(choice?.finish_reason ?? "");
    await logRequest({
      userId: opts.userId, feature: opts.feature, model, input: res.usage?.prompt_tokens ?? 0,
      output: res.usage?.completion_tokens ?? 0, latency: Date.now() - started, status: refused ? "refused" : "success",
    });
    if (refused) throw new AiError("Hindi ko masagot yan. Try a different message?", 422);
    if (!text) throw new AiError("AI reply was empty. Try again?", 502);
    return text;
  }

  if (last?.status === 429) throw new AiError("Free AI limit reached for now. Try again in a minute.", 503);
  if (last && last.status >= 500) throw new AiError("The AI is overloaded right now (Google says high demand). Try again in a minute.", 503);
  if (last?.status === 404) throw new AiError(`Gemini model "${last.model}" not found (check GEMINI_MODEL).`, 503);
  throw new AiError("AI took too long. Try again?", 504);
}

/** One AI round trip on the configured provider; always logged to ai_requests. */
async function rawCall(opts: CallOptions<z.ZodType | undefined>, messages: Anthropic.MessageParam[], json = false) {
  if (ENV.AI_PROVIDER === "gemini") return geminiCall(opts, messages, json);
  if (!anthropic) return ollamaCall(opts, messages, json);
  const model = opts.model ?? ENV.AI_MODEL;
  const started = Date.now();
  const useFallbacks = FALLBACK_MODELS.test(model);
  try {
    const res = await anthropic.beta.messages.create(
      {
        model,
        max_tokens: opts.maxTokens ?? 4000,
        system: opts.system,
        messages: messages as Anthropic.Beta.BetaMessageParam[],
        output_config: { effort: opts.effort ?? "low" },
        ...(useFallbacks ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
      },
      { timeout: opts.timeoutMs ?? 45_000 },
    );
    const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("").trim();
    const status = res.stop_reason === "refusal" ? "refused" : "success";
    await logRequest({
      userId: opts.userId, feature: opts.feature, model: res.model ?? model, input: res.usage.input_tokens,
      output: res.usage.output_tokens, latency: Date.now() - started, status,
    });
    if (status === "refused") throw new AiError("Hindi ko masagot yan. Try a different message?", 422);
    if (res.stop_reason === "max_tokens" && !text) throw new AiError("AI reply was cut off", 502);
    return text;
  } catch (e) {
    if (e instanceof AiError) throw e;
    const msg = e instanceof Error ? e.message : String(e);
    await logRequest({ userId: opts.userId, feature: opts.feature, model, input: 0, output: 0, latency: Date.now() - started, status: "error", error: msg });
    if (e instanceof Anthropic.RateLimitError) throw new AiError("AI is busy right now. Try again in a minute.", 503);
    if (e instanceof Anthropic.APIConnectionTimeoutError) throw new AiError("AI took too long. Try again?", 504);
    if (e instanceof Anthropic.AuthenticationError) throw new AiError("AI is not configured (check ANTHROPIC_API_KEY).", 503);
    if (e instanceof Anthropic.APIError) throw new AiError("AI service error. Try again?", 502);
    throw new AiError("AI request failed", 502);
  }
}

function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : text;
  const start = body.search(/[[{]/);
  const end = Math.max(body.lastIndexOf("}"), body.lastIndexOf("]"));
  if (start < 0 || end < start) throw new Error("no JSON object found");
  return JSON.parse(body.slice(start, end + 1));
}

/**
 * callClaude: the single entry point for every AI feature (Claude, Google Gemini, or local Ollama; see AI_PROVIDER).
 * - logs every call (success, refusal, error) to ai_requests
 * - SDK retries once on 429/5xx; per-call timeout
 * - json: asks for JSON only, validates with zod, one repair retry on parse/validation failure
 */
export async function callClaude<T extends z.ZodType>(opts: CallOptions<T> & { json: T }): Promise<z.infer<T>>;
export async function callClaude(opts: CallOptions<undefined>): Promise<string>;
export async function callClaude<T extends z.ZodType | undefined>(opts: CallOptions<T>): Promise<unknown> {
  if (!opts.json) return rawCall(opts, opts.messages);

  const system = `${opts.system}\n\nRespond with a single JSON object only. No prose, no markdown fences.`;
  const first = await rawCall({ ...opts, system }, opts.messages, true);
  const tryParse = (text: string) => {
    try {
      const r = opts.json!.safeParse(extractJson(text));
      return r.success ? { ok: true as const, data: r.data } : { ok: false as const, error: r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : "invalid JSON" };
    }
  };
  const p1 = tryParse(first);
  if (p1.ok) return p1.data;

  // one repair retry: show the model its own output and the validation error
  const repaired = await rawCall({ ...opts, system }, [
    ...opts.messages,
    { role: "assistant", content: first || "(empty)" },
    { role: "user", content: `That reply was not valid JSON for the required shape (${p1.error}). Reply again with only the corrected JSON object.` },
  ], true);
  const p2 = tryParse(repaired);
  if (p2.ok) return p2.data;
  await logRequest({ userId: opts.userId, feature: opts.feature, model: activeModel(opts.model), input: 0, output: 0, latency: 0, status: "invalid_output", error: p2.error });
  throw new AiError("AI returned an unexpected answer. Try again?", 502);
}
