import { sql } from "../config/db.js";
import type { ListEntries } from "../controllers/contributor/dto/dataset.dto.js";

/** Filtered dataset listing. allowedLanguages = null means all (admin). */
export async function listEntries(q: ListEntries.query, allowedLanguages: string[] | null, userId: string) {
  const where: string[] = [];
  const params: unknown[] = [];
  const add = (clause: string, v: unknown) => { params.push(v); where.push(clause.replace("?", `$${params.length}`)); };
  if (allowedLanguages) add("d.language_code = ANY(?::text[])", allowedLanguages);
  for (const k of ["language_code", "status", "category", "register", "spelling_style", "slang_status", "source"] as const) {
    if (q[k]) add(`d.${k} = ?`, q[k]);
  }
  if (q.ids) add("d.entry_id = ANY(?::text[])", q.ids.split(",").map((s) => s.trim()).filter(Boolean));
  if (q.created_by_me === "true") add("d.created_by = ?", userId);
  let order = "d.updated_at DESC";
  if (q.search?.trim()) {
    params.push(q.search.trim());
    const p = `$${params.length}`;
    where.push(`(d.text ILIKE '%' || ${p} || '%' OR d.meaning_en ILIKE '%' || ${p} || '%' OR d.standard_form ILIKE '%' || ${p} || '%'
              OR ${p} = ANY(d.tags) OR similarity(d.text, ${p}) > 0.2 OR similarity(COALESCE(d.meaning_en, ''), ${p}) > 0.2)`);
    order = `GREATEST(similarity(d.text, ${p}), similarity(COALESCE(d.meaning_en, ''), ${p})) DESC, d.updated_at DESC`;
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const [{ total }] = await sql.query(`SELECT count(*)::int AS total FROM dataset_entries d ${whereSql}`, params);
  params.push(q.limit, q.offset);
  const entries = await sql.query(
    `SELECT d.*, u.display_name AS created_by_name FROM dataset_entries d LEFT JOIN users u ON u.user_id = d.created_by
     ${whereSql} ORDER BY ${order} LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );
  return { entries, total: total as number };
}
