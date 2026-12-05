import { sql } from "../../config/db.js";
import { ENV } from "../../config/env.js";

/** Embedding dims of the configured model (bge-m3 = 1024). The DB column is vector(1024). */
const DIMS = 1024;
let vectorReady: Promise<boolean> | null = null;
let warned = false;

/** True when the embedding column exists (pgvector installed + migration 004 applied). */
export function vectorEnabled(): Promise<boolean> {
  vectorReady ??= sql`SELECT 1 FROM information_schema.columns WHERE table_name = 'dataset_entries' AND column_name = 'embedding'`
    .then((r) => r.length > 0 && !!ENV.EMBED_MODEL)
    .catch(() => false);
  return vectorReady;
}

/** Text that gets embedded: how it's said + the standard form + what it means, so English queries find slang. */
export const embedText = (e: { text: string; standard_form?: string | null; meaning_en?: string | null }) =>
  [e.text, e.standard_form && e.standard_form !== e.text ? e.standard_form : null, e.meaning_en].filter(Boolean).join(" | ");

/** Ollama /api/embed. Returns null (never throws) when the model or Ollama is unavailable. */
export async function embed(texts: string[], timeoutMs = 60_000): Promise<number[][] | null> {
  if (!texts.length) return [];
  try {
    const r = await fetch(`${ENV.OLLAMA_URL}/api/embed`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: ENV.EMBED_MODEL, input: texts, keep_alive: "30m", options: { num_gpu: 0 } }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!r.ok) throw new Error(`ollama embed ${r.status}: ${(await r.text()).slice(0, 160)}`);
    const { embeddings } = (await r.json()) as { embeddings: number[][] };
    if (embeddings?.[0]?.length !== DIMS) throw new Error(`expected ${DIMS}-dim vectors from ${ENV.EMBED_MODEL}`);
    return embeddings;
  } catch (e) {
    if (!warned) { console.warn("Embeddings unavailable, using trigram-only retrieval:", e instanceof Error ? e.message : e); warned = true; }
    return null;
  }
}
export const toVector = (v: number[]) => `[${v.map((x) => x.toFixed(6)).join(",")}]`;

const queryCache = new Map<string, string>();
/** Query vector literal (cached, short timeout so a slow embedder never blocks a reply). */
export async function queryVector(q: string): Promise<string | null> {
  const key = q.trim().toLowerCase().slice(0, 500);
  const hit = queryCache.get(key);
  if (hit) return hit;
  const v = await embed([key], 8_000);
  if (!v) return null;
  const lit = toVector(v[0]);
  if (queryCache.size > 500) queryCache.delete(queryCache.keys().next().value!);
  queryCache.set(key, lit);
  return lit;
}

/** Embeds approved entries that have no vector yet. Returns how many were embedded. */
export async function embedPending(limit = 500, batch = 32): Promise<number> {
  if (!(await vectorEnabled())) return 0;
  let done = 0;
  while (done < limit) {
    const rows = await sql`SELECT entry_id, text, standard_form, meaning_en FROM dataset_entries
                           WHERE status = 'approved' AND embedding IS NULL ORDER BY id LIMIT ${Math.min(batch, limit - done)}`;
    if (!rows.length) break;
    const vecs = await embed(rows.map((r) => embedText(r as { text: string })));
    if (!vecs) break;
    await sql.query(
      `UPDATE dataset_entries d SET embedding = x.v::vector, embedding_model = $3
       FROM unnest($1::text[], $2::text[]) AS x(id, v) WHERE d.entry_id = x.id`,
      [rows.map((r) => r.entry_id), vecs.map(toVector), ENV.EMBED_MODEL],
    );
    done += rows.length;
  }
  return done;
}

let running: Promise<void> | null = null;
/** Fire-and-forget backfill after approvals/imports; never blocks or fails a request. */
export function scheduleEmbedding() {
  if (running) return;
  running = (async () => {
    try { await embedPending(2000); } catch (e) { console.warn("background embedding failed", e); } finally { running = null; }
  })();
}
