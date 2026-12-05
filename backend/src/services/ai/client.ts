import Anthropic from "@anthropic-ai/sdk";
import type { z } from "zod";
import { ENV } from "../../config/env.js";
import { sql } from "../../config/db.js";

export type AiFeature = "translate" | "detect" | "normalize" | "laugh" | "tutor" | "grade" | "authoring" | "dataset_suggest";
type Effort = "low" | "medium" | "high";

// One client for the whole app. maxRetries: 1 = retry once on 429 / 5xx / connection errors.
const anthropic = new Anthropic({ apiKey: ENV.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 60_000 });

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

/** One Messages API round trip; always logged to ai_requests. */
async function rawCall(opts: CallOptions<z.ZodType | undefined>, messages: Anthropic.MessageParam[]) {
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
 * callClaude: the single entry point for every AI feature.
 * - logs every call (success, refusal, error) to ai_requests
 * - SDK retries once on 429/5xx; per-call timeout
 * - json: asks for JSON only, validates with zod, one repair retry on parse/validation failure
 */
export async function callClaude<T extends z.ZodType>(opts: CallOptions<T> & { json: T }): Promise<z.infer<T>>;
export async function callClaude(opts: CallOptions<undefined>): Promise<string>;
export async function callClaude<T extends z.ZodType | undefined>(opts: CallOptions<T>): Promise<unknown> {
  if (!opts.json) return rawCall(opts, opts.messages);

  const system = `${opts.system}\n\nRespond with a single JSON object only. No prose, no markdown fences.`;
  const first = await rawCall({ ...opts, system }, opts.messages);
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
  ]);
  const p2 = tryParse(repaired);
  if (p2.ok) return p2.data;
  await logRequest({ userId: opts.userId, feature: opts.feature, model: opts.model ?? ENV.AI_MODEL, input: 0, output: 0, latency: 0, status: "invalid_output", error: p2.error });
  throw new AiError("AI returned an unexpected answer. Try again?", 502);
}
