import type { Request, Response } from "express";
import { scheduleEmbedding } from "../../services/ai/embeddings.js";
import { sql } from "../../config/db.js";
import { parseOr400 } from "../../utils/validate.js";
import { parseCsv, toCsv } from "../../utils/csv.js";
import { logActivity } from "../../utils/activityLogger.js";
import { TALLY_SQL, naturalness, type Tally } from "../../utils/voteTally.js";
import { EntryFields } from "../contributor/dto/dataset.dto.js";
import {
  BulkSchema,
  ImportSchema,
  ExportQuery,
  VotePairSchema,
  PromoteSchema,
  PairStatusSchema,
  type ImportPreview,
} from "./dto/dataset.dto.js";

// ---------- bulk review ----------
const BULK_STATUS = {
  approve: "approved",
  reject: "rejected",
  stale: "stale",
  pending_review: "pending_review",
} as const;

/** One statement: update + one history row per entry. */
export async function bulkUpdateEntries(req: Request, res: Response) {
  const b = parseOr400(BulkSchema, req.body, res);
  if (!b) return;
  const uid = req.user!.user_id;
  const status = BULK_STATUS[b.action];
  const [r] = await sql`
    WITH before AS (SELECT entry_id, status FROM dataset_entries WHERE entry_id = ANY(${b.entry_ids}::text[]) AND status <> ${status}),
    u AS (UPDATE dataset_entries d SET status = ${status}, reviewed_by = ${uid}, reviewed_at = now(),
            review_note = COALESCE(${b.note ?? null}, d.review_note)
          FROM before WHERE d.entry_id = before.entry_id RETURNING d.entry_id),
    h AS (INSERT INTO dataset_entry_history (entry_id, changed_by, action, before, after)
          SELECT before.entry_id, ${uid}, ${"bulk:" + b.action}, jsonb_build_object('status', before.status), jsonb_build_object('status', ${status}::text)
          FROM before JOIN u USING (entry_id) RETURNING 1)
    SELECT (SELECT count(*)::int FROM u) AS updated`;
  await logActivity(uid, `dataset.bulk_${b.action}`, {
    target_type: "dataset_entry",
    metadata: { count: r.updated },
  });
  if (b.action === "approve") scheduleEmbedding();
  res.json({ updated: r.updated });
}

// ---------- imports ----------
const MAX_ROWS = 2000;
type Row = Record<string, unknown>;

function rowsFrom(format: "csv" | "json", content: string): Row[] {
  if (format === "csv") {
    const [header, ...data] = parseCsv(content);
    if (!header) return [];
    const cols = header.map((h) => h.trim().toLowerCase());
    return data.map((cells) =>
      Object.fromEntries(cols.map((c, i) => [c, cells[i] ?? ""])),
    );
  }
  const t = content.trim();
  if (t.startsWith("[")) return JSON.parse(t);
  return t
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l)); // JSONL
}

function normalizeRow(r: Row, defaultLang?: string) {
  const blank = (v: unknown) => (v === "" || v === undefined ? undefined : v);
  const tags =
    typeof r.tags === "string"
      ? r.tags
          .split(/[|;]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : r.tags;
  return {
    language_code: blank(r.language_code) ?? defaultLang,
    text: r.text,
    standard_form: blank(r.standard_form) ?? null,
    meaning_en: blank(r.meaning_en) ?? null,
    register: blank(r.register),
    spelling_style: blank(r.spelling_style),
    category: blank(r.category),
    context: blank(r.context) ?? null,
    tags: blank(tags),
    slang_status: blank(r.slang_status),
  };
}

/** Validates every row. Never writes. */
async function validateImport(b: ImportPreview.body) {
  let raw: Row[];
  try {
    raw = rowsFrom(b.format, b.content);
  } catch {
    return {
      fatal:
        "Could not parse the file. Check that it is valid " +
        b.format.toUpperCase() +
        ".",
    };
  }
  if (!Array.isArray(raw))
    return { fatal: "JSON must be an array of objects or one object per line" };
  if (raw.length > MAX_ROWS)
    return {
      fatal: `Too many rows (${raw.length}). Max ${MAX_ROWS} per import.`,
    };
  const langs = new Set(
    (await sql`SELECT language_code FROM languages`).map(
      (l) => l.language_code as string,
    ),
  );
  const errors: ImportPreview.rowError[] = [];
  const valid: (ReturnType<typeof EntryFields.parse> & { row: number })[] = [];
  const seen = new Set<string>();
  raw.forEach((r, i) => {
    const row = i + 2; // header is row 1 in a spreadsheet
    const p = EntryFields.safeParse(
      normalizeRow(r ?? {}, b.default_language_code),
    );
    if (!p.success)
      return errors.push({
        row,
        message: p.error.issues
          .map((x) => `${x.path.join(".") || "row"}: ${x.message}`)
          .join("; "),
      });
    if (!langs.has(p.data.language_code))
      return errors.push({
        row,
        message: `Unknown language_code "${p.data.language_code}"`,
      });
    const key = `${p.data.language_code}|${p.data.text.toLowerCase()}`;
    if (seen.has(key))
      return errors.push({
        row,
        message: "Duplicate of an earlier row in this file",
      });
    seen.add(key);
    valid.push({ ...p.data, row });
  });
  // existing duplicates in the dataset
  if (valid.length) {
    const existing =
      await sql`SELECT language_code || '|' || lower(text) AS k FROM dataset_entries
                               WHERE (language_code || '|' || lower(text)) = ANY(${valid.map((v) => `${v.language_code}|${v.text.toLowerCase()}`)}::text[])`;
    const dup = new Set(existing.map((e) => e.k as string));
    for (let i = valid.length - 1; i >= 0; i--) {
      const v = valid[i];
      if (dup.has(`${v.language_code}|${v.text.toLowerCase()}`)) {
        errors.push({ row: v.row, message: "Already in the dataset" });
        valid.splice(i, 1);
      }
    }
  }
  errors.sort((a, b2) => a.row - b2.row);
  return { row_count: raw.length, valid, errors };
}

export async function previewImport(
  req: Request,
  res: Response<ImportPreview.response | ImportPreview.error>,
) {
  const b = parseOr400(ImportSchema, req.body, res);
  if (!b) return;
  const v = await validateImport(b);
  if ("fatal" in v) return res.status(400).json({ message: v.fatal! });
  res.json({
    row_count: v.row_count,
    valid_count: v.valid.length,
    errors: v.errors.slice(0, 200),
    sample: v.valid.slice(0, 10),
  });
}

/** Confirm: valid rows go in as pending_review (never straight to approved) + one import report. */
export async function confirmImport(req: Request, res: Response) {
  const b = parseOr400(ImportSchema, req.body, res);
  if (!b) return;
  const v = await validateImport(b);
  if ("fatal" in v) return res.status(400).json({ message: v.fatal });
  if (!v.valid.length)
    return res
      .status(400)
      .json({
        message: "No valid rows to import",
        errors: v.errors.slice(0, 200),
      });
  const uid = req.user!.user_id;
  const [report] = await sql`
    WITH imp AS (
      INSERT INTO dataset_imports (filename, format, row_count, accepted_count, rejected_count, errors, imported_by)
      VALUES (${b.filename}, ${b.format}, ${v.row_count}, ${v.valid.length}, ${v.errors.length}, ${JSON.stringify(v.errors.slice(0, 500))}::jsonb, ${uid})
      RETURNING *),
    rows AS (SELECT * FROM jsonb_to_recordset(${JSON.stringify(v.valid)}::jsonb) AS x(
      language_code text, text text, standard_form text, meaning_en text, register text, spelling_style text,
      category text, context text, tags text[], slang_status text)),
    ins AS (INSERT INTO dataset_entries (language_code, text, standard_form, meaning_en, register, spelling_style, category, context, tags,
                                         slang_status, source, status, created_by, import_id)
            SELECT r.language_code, r.text, r.standard_form, r.meaning_en, r.register, r.spelling_style, r.category, r.context,
                   COALESCE(r.tags, '{}'), r.slang_status, 'import', 'pending_review', ${uid}, imp.import_id
            FROM rows r CROSS JOIN imp RETURNING entry_id),
    h AS (INSERT INTO dataset_entry_history (entry_id, changed_by, action, before, after)
          SELECT entry_id, ${uid}, 'import', NULL, jsonb_build_object('status', 'pending_review') FROM ins RETURNING 1)
    SELECT imp.*, (SELECT count(*)::int FROM ins) AS inserted FROM imp`;
  await logActivity(uid, "dataset.import", {
    target_type: "dataset_import",
    target_id: report.import_id,
    metadata: { accepted: report.inserted, rejected: v.errors.length },
  });
  res.status(201).json({ import: report });
}

export async function listImports(_req: Request, res: Response) {
  const imports = await sql`SELECT i.*, u.display_name AS imported_by_name,
                              (SELECT count(*)::int FROM dataset_entries d WHERE d.import_id = i.import_id AND d.status = 'approved') AS approved_since
                            FROM dataset_imports i LEFT JOIN users u ON u.user_id = i.imported_by ORDER BY i.id DESC LIMIT 50`;
  res.json({ imports });
}

const EXPORT_COLUMNS = [
  "entry_id",
  "language_code",
  "text",
  "standard_form",
  "meaning_en",
  "register",
  "spelling_style",
  "category",
  "context",
  "tags",
  "slang_status",
  "naturalness_score",
  "source",
  "updated_at",
];

/** Approved data only. */
export async function exportEntries(req: Request, res: Response) {
  const q = parseOr400(ExportQuery, req.query, res);
  if (!q) return;
  const rows = await sql.query(
    `SELECT ${EXPORT_COLUMNS.join(", ")} FROM dataset_entries WHERE status = 'approved' AND ($1::text IS NULL OR language_code = $1) ORDER BY language_code, id`,
    [q.language_code ?? null],
  );
  const stamp = new Date().toISOString().slice(0, 10);
  const name = `slangwise-${q.language_code ?? "all"}-${stamp}.${q.format}`;
  await logActivity(req.user!.user_id, "dataset.export", {
    metadata: {
      format: q.format,
      rows: rows.length,
      language_code: q.language_code ?? null,
    },
  });
  res.setHeader("Content-Disposition", `attachment; filename="${name}"`);
  if (q.format === "csv") {
    res.type("text/csv").send(toCsv(rows as Row[], EXPORT_COLUMNS));
  } else {
    res
      .type("application/x-ndjson")
      .send(rows.map((r) => JSON.stringify(r)).join("\n") + "\n");
  }
}

// ---------- vote pairs / results ----------
export async function listVoteResults(req: Request, res: Response) {
  const status =
    req.query.status === "closed"
      ? "closed"
      : req.query.status === "all"
        ? null
        : "open";
  const pairs = await sql.query(
    `SELECT vp.*, ${TALLY_SQL} AS tally FROM vote_pairs vp WHERE ($1::text IS NULL OR vp.status = $1) ORDER BY vp.id DESC LIMIT 200`,
    [status],
  );
  res.json({
    pairs: pairs.map((p) => ({
      ...p,
      naturalness_a: naturalness(p.tally as Tally, "a"),
      naturalness_b: naturalness(p.tally as Tally, "b"),
    })),
  });
}

export async function createVotePair(req: Request, res: Response) {
  const b = parseOr400(VotePairSchema, req.body, res);
  if (!b) return;
  const [pair] = await sql`
    INSERT INTO vote_pairs (language_code, prompt_en, option_a, option_b, source_a, source_b, linked_entry_id, created_by)
    VALUES (${b.language_code}, ${b.prompt_en}, ${b.option_a}, ${b.option_b}, ${b.source_a}, ${b.source_b}, ${b.linked_entry_id ?? null}, ${req.user!.user_id})
    RETURNING *`;
  res.status(201).json({ pair });
}

export async function updateVotePairStatus(
  req: Request<{ pairId: string }>,
  res: Response,
) {
  const b = parseOr400(PairStatusSchema, req.body, res);
  if (!b) return;
  const [pair] =
    await sql`UPDATE vote_pairs SET status = ${b.status} WHERE pair_id = ${req.params.pairId} RETURNING *`;
  if (!pair) return res.status(404).json({ message: "Pair not found" });
  res.json({ pair });
}

/**
 * Promote the winning phrasing: approved dataset entry (or the linked entry, if it is that option) gets the
 * crowd naturalness score; the pair closes. An admin is the human approver here.
 */
export async function promoteVotePair(
  req: Request<{ pairId: string }>,
  res: Response,
) {
  const b = parseOr400(PromoteSchema, req.body, res);
  if (!b) return;
  const uid = req.user!.user_id;
  const [pair] = await sql.query(
    `SELECT vp.*, ${TALLY_SQL} AS tally FROM vote_pairs vp WHERE vp.pair_id = $1`,
    [req.params.pairId],
  );
  if (!pair) return res.status(404).json({ message: "Pair not found" });
  if (pair.promoted_entry_id)
    return res.status(409).json({ message: "Already promoted" });
  const text = b.option === "a" ? pair.option_a : pair.option_b;
  const score = naturalness(pair.tally as Tally, b.option);

  // already in the dataset? update its score instead of duplicating it
  const [existing] =
    await sql`SELECT entry_id, status FROM dataset_entries WHERE language_code = ${pair.language_code} AND lower(text) = lower(${text}) LIMIT 1`;
  let entryId: string;
  if (existing) {
    const [e] = await sql`
      WITH u AS (UPDATE dataset_entries SET naturalness_score = ${score}, status = 'approved', reviewed_by = ${uid}, reviewed_at = now()
                 WHERE entry_id = ${existing.entry_id} RETURNING entry_id, status)
      INSERT INTO dataset_entry_history (entry_id, changed_by, action, before, after)
      SELECT entry_id, ${uid}, 'vote_promote', jsonb_build_object('status', ${existing.status}::text), jsonb_build_object('status', status, 'naturalness_score', ${score}::numeric) FROM u
      RETURNING entry_id`;
    entryId = e.entry_id;
  } else {
    const [e] = await sql`
      WITH ins AS (INSERT INTO dataset_entries (language_code, text, meaning_en, register, spelling_style, category, context, tags,
                                                slang_status, source, status, naturalness_score, created_by, reviewed_by, reviewed_at)
                   VALUES (${pair.language_code}, ${text}, ${pair.prompt_en}, ${b.register}, ${b.spelling_style}, 'phrase',
                           ${"Won a Tama ba? vote: " + pair.prompt_en}, ARRAY['tama-ba'], 'current', 'admin', 'approved', ${score}, ${uid}, ${uid}, now())
                   RETURNING *)
      INSERT INTO dataset_entry_history (entry_id, changed_by, action, before, after)
      SELECT entry_id, ${uid}, 'vote_promote', NULL, jsonb_build_object('status', status, 'naturalness_score', naturalness_score) FROM ins
      RETURNING entry_id`;
    entryId = e.entry_id;
  }
  // the linked entry (if a different one) also learns from the crowd
  if (pair.linked_entry_id && pair.linked_entry_id !== entryId) {
    const linkedText = (
      await sql`SELECT text FROM dataset_entries WHERE entry_id = ${pair.linked_entry_id}`
    )[0]?.text as string | undefined;
    const linkedOpt =
      linkedText?.toLowerCase() === pair.option_a.toLowerCase()
        ? "a"
        : linkedText?.toLowerCase() === pair.option_b.toLowerCase()
          ? "b"
          : null;
    if (linkedOpt)
      await sql`UPDATE dataset_entries SET naturalness_score = ${naturalness(pair.tally as Tally, linkedOpt)} WHERE entry_id = ${pair.linked_entry_id}`;
  }
  const [updated] =
    await sql`UPDATE vote_pairs SET promoted_entry_id = ${entryId}, status = 'closed' WHERE pair_id = ${pair.pair_id} RETURNING *`;
  await logActivity(uid, "vote.promote", {
    target_type: "vote_pair",
    target_id: pair.pair_id,
    metadata: { entry_id: entryId, naturalness: score },
  });
  scheduleEmbedding();
  res.json({ pair: updated, entry_id: entryId, naturalness_score: score });
}
