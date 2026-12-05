import { pool, sql } from "../config/db.js";
import { ENV } from "../config/env.js";
import { embedPending, vectorEnabled } from "../services/ai/embeddings.js";

/** npm run db:embed: embeds every approved entry that has no vector yet (idempotent). */
if (!(await vectorEnabled())) {
  console.log("pgvector column missing: run npm run db:init first (needs the vector extension).");
} else {
  let total = 0;
  for (;;) {
    const n = await embedPending(256);
    total += n;
    if (n) console.log(`embedded ${total}...`);
    if (n < 256) break;
  }
  const [{ left }] = await sql`SELECT count(*)::int AS left FROM dataset_entries WHERE status = 'approved' AND embedding IS NULL`;
  console.log(`Done: ${total} entries embedded with ${ENV.EMBED_MODEL}; ${left} approved entries still without a vector.`);
  if (left) console.log(`Is Ollama running with the model? Try: ollama pull ${ENV.EMBED_MODEL}`);
}
await pool.end();
