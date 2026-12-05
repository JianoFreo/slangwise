import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { neon, neonConfig, Pool } from "@neondatabase/serverless";
import ws from "ws";
import { ENV } from "./env.js";

neonConfig.webSocketConstructor = ws;

export const sql = neon(ENV.DATABASE_URL); // single statements (HTTP)
export const pool = new Pool({ connectionString: ENV.DATABASE_URL }); // transactions

// src/config -> src/db/migrations (dev) and dist/config -> dist/db/migrations (build copies them)
const MIGRATIONS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../db/migrations");

export async function connectDb() {
  await sql`SELECT 1`;
  console.log("Database reachable");
}

/**
 * Applies every pending SQL migration in db/migrations, in filename order, each in its own
 * transaction, and records it in schema_migrations. Safe to run on every startup.
 * An advisory lock keeps two instances from migrating at the same time.
 */
export async function syncSchema() {
  const client = await pool.connect();
  try {
    await client.query("SELECT pg_advisory_lock(hashtext('slangwise_schema_sync'))");
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
    const done = new Set((await client.query("SELECT name FROM schema_migrations")).rows.map((r) => r.name));
    const files = fs.readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith(".sql")).sort();
    let applied = 0;
    for (const file of files) {
      if (done.has(file)) continue;
      console.log("Applying migration", file);
      await client.query("BEGIN");
      try {
        await client.query(fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8"));
        await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
        await client.query("COMMIT");
        applied++;
      } catch (e) {
        await client.query("ROLLBACK");
        throw new Error(`Migration ${file} failed: ${(e as Error).message}`);
      }
    }
    console.log(applied ? `Schema synced (${applied} migration(s) applied)` : "Schema up to date");
  } finally {
    await client.query("SELECT pg_advisory_unlock(hashtext('slangwise_schema_sync'))").catch(() => {});
    client.release();
  }
}
