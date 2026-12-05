import { sql } from "../config/db.js";

/**
 * Builds a parameterized UPDATE from a zod-validated partial object.
 * Column names come from the validated schema keys (never raw user input), values are bound.
 */
export async function updateRow<T = Record<string, unknown>>(
  table: string, idColumn: string, id: string, patch: Record<string, unknown>, returning = "*",
): Promise<T | null> {
  const entries = Object.entries(patch).filter(([, v]) => v !== undefined);
  if (!entries.length) {
    const rows = await sql.query(`SELECT ${returning} FROM ${table} WHERE ${idColumn} = $1`, [id]);
    return (rows[0] as T) ?? null;
  }
  const sets = entries.map(([k], i) => `${k} = $${i + 2}`).join(", ");
  const values = entries.map(([, v]) => (v !== null && typeof v === "object" && !Array.isArray(v) ? JSON.stringify(v) : v));
  const rows = await sql.query(`UPDATE ${table} SET ${sets} WHERE ${idColumn} = $1 RETURNING ${returning}`, [id, ...values]);
  return (rows[0] as T) ?? null;
}
