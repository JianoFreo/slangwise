/**
 * npm run data:fetch: pulls openly licensed data on how Filipinos actually talk and text, and loads it
 * into dataset_entries (idempotent: rows already in the dataset are skipped).
 *
 *  - Wiktionary (CC BY-SA 4.0): Tagalog slang, colloquialisms, internet + text-messaging slang, interjections;
 *    Cebuano slang. Definitions + usage examples via the Wiktionary REST API.
 *  - Tatoeba via manythings.org (CC BY 2.0 FR): Tagalog and Cebuano sentences with English translations,
 *    each row keeps its tatoeba.org attribution.
 *
 * Curated rows go in as approved (source 'import', tagged with their origin) so the AI can use them right away;
 * anything labelled vulgar/derogatory/offensive goes to pending_review for a human to decide.
 * Raw downloads are cached in backend/.cache/external so re-runs don't hit the sources again.
 * Afterwards approved rows get embeddings (npm run db:embed does the same on its own).
 */
import fs from "fs";
import path from "path";
import zlib from "zlib";
import { fileURLToPath } from "url";
import { sql, pool } from "../config/db.js";
import { embedPending, vectorEnabled } from "../services/ai/embeddings.js";

const UA = "SlangwiseDatasetBuilder/1.0 (educational language-learning project)";
const CACHE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../.cache/external");
fs.mkdirSync(CACHE, { recursive: true });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface Row {
  language_code: string; text: string; standard_form: string | null; meaning_en: string | null; register: string; spelling_style: string;
  category: string; context: string | null; tags: string[]; slang_status: string; status: "approved" | "pending_review";
}

async function cachedFetch(url: string, file: string, binary = false): Promise<Buffer | null> {
  const p = path.join(CACHE, file);
  if (fs.existsSync(p)) return fs.readFileSync(p);
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA, "Api-User-Agent": UA }, signal: AbortSignal.timeout(30_000) });
      if (r.status === 404) { fs.writeFileSync(p, binary ? Buffer.alloc(0) : "null"); return null; }
      if (r.status === 429 || r.status >= 500) { await sleep(2000 * (attempt + 1)); continue; }
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      const buf = Buffer.from(await r.arrayBuffer());
      fs.writeFileSync(p, buf);
      return buf;
    } catch (e) {
      if (attempt === 2) { console.warn("  fetch failed:", url, e instanceof Error ? e.message : e); return null; }
      await sleep(1500);
    }
  }
  return null;
}

/** Minimal .zip reader (central directory + deflate), enough for the manythings.org archives. */
function unzip(buf: Buffer): Map<string, Buffer> {
  const out = new Map<string, Buffer>();
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0) throw new Error("not a zip file");
  let p = buf.readUInt32LE(eocd + 16);
  const count = buf.readUInt16LE(eocd + 10);
  for (let i = 0; i < count; i++) {
    const method = buf.readUInt16LE(p + 10), size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28), extra = buf.readUInt16LE(p + 30), comment = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
    const dataStart = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const raw = buf.subarray(dataStart, dataStart + size);
    out.set(name, method === 8 ? zlib.inflateRawSync(raw) : raw);
    p += 46 + nameLen + extra + comment;
  }
  return out;
}

const stripHtml = (h: string) =>
  h.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

// ---------- Wiktionary ----------
const WIKI_CATEGORIES: { category: string; lang: "tl" | "ceb"; language_code: string; kind: "slang" | "phrase" | "text" | "internet" }[] = [
  { category: "Tagalog_text_messaging_slang", lang: "tl", language_code: "tl-taglish", kind: "text" },
  { category: "Tagalog_internet_slang", lang: "tl", language_code: "tl-taglish", kind: "internet" },
  { category: "Tagalog_slang", lang: "tl", language_code: "tl-taglish", kind: "slang" },
  { category: "Tagalog_informal_terms", lang: "tl", language_code: "tl-taglish", kind: "slang" },
  { category: "Tagalog_colloquialisms", lang: "tl", language_code: "tl-taglish", kind: "phrase" },
  { category: "Tagalog_interjections", lang: "tl", language_code: "tl-taglish", kind: "phrase" },
  { category: "Cebuano_internet_slang", lang: "ceb", language_code: "ceb", kind: "internet" },
  { category: "Cebuano_slang", lang: "ceb", language_code: "ceb", kind: "slang" },
];
const SKIP_LABEL = /\b(obsolete|archaic|historical)\b/i;
const SENSITIVE = /\b(vulgar|derogatory|offensive|ethnic slur|slur|pejorative)\b/i;

async function categoryMembers(category: string): Promise<string[]> {
  const titles: string[] = [];
  let cont = "";
  for (let page = 0; page < 20; page++) {
    const url = `https://en.wiktionary.org/w/api.php?action=query&list=categorymembers&cmtitle=Category:${category}&cmlimit=500&cmnamespace=0&format=json${cont ? `&cmcontinue=${encodeURIComponent(cont)}` : ""}`;
    const buf = await cachedFetch(url, `wikt-cat-${category}-${page}.json`);
    if (!buf) break;
    const j = JSON.parse(buf.toString("utf8"));
    titles.push(...(j.query?.categorymembers ?? []).map((m: { title: string }) => m.title));
    cont = j.continue?.cmcontinue ?? "";
    if (!cont) break;
  }
  return titles;
}

interface WiktDef { definition: string; parsedExamples?: { example: string; translation?: string }[]; examples?: string[] }
async function wiktionaryRows(): Promise<Row[]> {
  // a term can sit in several categories: the first (most specific) one wins
  const terms = new Map<string, (typeof WIKI_CATEGORIES)[number]>();
  for (const c of WIKI_CATEGORIES) {
    const titles = await categoryMembers(c.category);
    console.log(`  Wiktionary ${c.category}: ${titles.length} terms`);
    for (const t of titles) if (!terms.has(`${c.lang}|${t}`)) terms.set(`${c.lang}|${t}`, c);
  }
  const rows: Row[] = [];
  const list = [...terms.entries()];
  let i = 0;
  const worker = async () => {
    while (i < list.length) {
      const [key, c] = list[i++];
      const title = key.split("|")[1];
      const buf = await cachedFetch(`https://en.wiktionary.org/api/rest_v1/page/definition/${encodeURIComponent(title.replace(/ /g, "_"))}`,
        `wikt-def-${Buffer.from(title).toString("base64url")}.json`);
      if (!buf || !buf.length) continue;
      const j = JSON.parse(buf.toString("utf8") || "null");
      const sections: { partOfSpeech: string; definitions: WiktDef[] }[] = j?.[c.lang] ?? [];
      const defs = sections.flatMap((s) => s.definitions.map((d) => ({ ...d, pos: s.partOfSpeech })))
        .filter((d) => stripHtml(d.definition) && !SKIP_LABEL.test(stripHtml(d.definition)));
      if (!defs.length) continue;
      const meanings = defs.slice(0, 3).map((d) => stripHtml(d.definition));
      const allText = meanings.join(" ");
      // "Alternative spelling of X" / "abbreviation of X" style entries tell us the standard form
      const altOf = allText.match(/\b(?:alternative (?:form|spelling)|abbreviation|clipping|misspelling|contraction|initialism|syllabic abbreviation|text messaging form) of ([^\s;,.()]+(?: [^\s;,.()]+)?)/i);
      const isText = c.kind === "text" || (altOf && /abbreviation|text messaging|initialism|contraction/i.test(altOf[0]));
      const sensitive = SENSITIVE.test(allText);
      const dated = /\b(dated|old-fashioned)\b/i.test(allText);
      const source = `Source: Wiktionary "${title}" (CC BY-SA 4.0)`;
      rows.push({
        language_code: c.language_code, text: clip(title, 500), standard_form: altOf ? clip(altOf[1], 500) : null,
        meaning_en: clip(meanings.join("; "), 500), register: c.kind === "internet" ? "genz" : "casual",
        spelling_style: isText ? "textspeak" : c.kind === "internet" ? "genz" : "casual_chat",
        category: isText ? "spelling_variant" : c.kind === "phrase" ? "phrase" : "slang",
        context: clip(`${defs[0].pos}. ${source}`, 500),
        tags: ["wiktionary", c.category.toLowerCase(), ...(sensitive ? ["sensitive"] : [])],
        slang_status: dated ? "dated" : c.kind === "phrase" ? "na" : "current",
        status: sensitive ? "pending_review" : "approved",
      });
      // real usage examples with translations (these show how it's used in a sentence/text)
      for (const ex of defs.flatMap((d) => d.parsedExamples ?? []).slice(0, 2)) {
        const text = stripHtml(ex.example);
        if (!text || text.length > 300) continue;
        rows.push({
          language_code: c.language_code, text, standard_form: null, meaning_en: ex.translation ? clip(stripHtml(ex.translation), 500) : null,
          register: c.kind === "internet" ? "genz" : "casual", spelling_style: isText ? "textspeak" : "casual_chat",
          category: "example_dialogue", context: clip(`Example of "${title}". ${source}`, 500),
          tags: ["wiktionary", "example", ...(sensitive ? ["sensitive"] : [])], slang_status: dated ? "dated" : "na",
          status: sensitive ? "pending_review" : "approved",
        });
      }
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  return rows;
}

// ---------- Tatoeba (via manythings.org Anki exports) ----------
async function tatoebaRows(): Promise<Row[]> {
  const rows: Row[] = [];
  for (const [file, language_code] of [["tgl", "tl-taglish"], ["ceb", "ceb"]] as const) {
    const buf = await cachedFetch(`https://www.manythings.org/anki/${file}-eng.zip`, `${file}-eng.zip`, true);
    if (!buf?.length) continue;
    const txt = [...unzip(buf).entries()].find(([n]) => n.endsWith(".txt") && !n.startsWith("_"))?.[1].toString("utf8") ?? "";
    let n = 0;
    for (const line of txt.split(/\r?\n/)) {
      const [en, fil, attribution] = line.split("\t");
      if (!en || !fil || fil.length > 300) continue;
      // Tagalog with the textbook "ay" inversion is formal register: park it under Formal Filipino (not used for Taglish).
      const formal = file === "tgl" && / ay /i.test(` ${fil} `);
      rows.push({
        language_code: formal ? "fil-formal" : language_code, text: fil.trim(), standard_form: null, meaning_en: en.trim(),
        register: formal ? "formal" : "casual", spelling_style: "standard", category: "example_dialogue",
        context: clip(`Sentence from Tatoeba. ${attribution?.trim() ?? "CC-BY 2.0 (France), tatoeba.org"}`, 500),
        tags: ["tatoeba"], slang_status: "na", status: "approved",
      });
      n++;
    }
    console.log(`  Tatoeba ${file}-eng: ${n} sentence pairs`);
  }
  return rows;
}

// ---------- load ----------
async function load(name: string, rows: Row[]) {
  // de-dupe inside the batch, then skip what's already in the dataset
  const seen = new Set<string>();
  const unique = rows.filter((r) => { const k = `${r.language_code}|${r.text.toLowerCase()}`; return seen.has(k) ? false : (seen.add(k), true); });
  const existing = new Set((await sql`SELECT language_code || '|' || lower(text) AS k FROM dataset_entries`).map((r) => r.k as string));
  const fresh = unique.filter((r) => !existing.has(`${r.language_code}|${r.text.toLowerCase()}`));
  if (!fresh.length) { console.log(`  ${name}: nothing new`); return; }
  const [report] = await sql`
    WITH imp AS (
      INSERT INTO dataset_imports (filename, format, row_count, accepted_count, rejected_count, errors)
      VALUES (${name}, 'json', ${rows.length}, ${fresh.length}, ${rows.length - fresh.length},
              ${JSON.stringify([{ row: 0, message: `${rows.length - fresh.length} duplicates skipped` }])}::jsonb)
      RETURNING import_id),
    src AS (SELECT * FROM jsonb_to_recordset(${JSON.stringify(fresh)}::jsonb) AS x(
      language_code text, text text, standard_form text, meaning_en text, register text, spelling_style text,
      category text, context text, tags text[], slang_status text, status text)),
    ins AS (INSERT INTO dataset_entries (language_code, text, standard_form, meaning_en, register, spelling_style, category, context, tags,
                                         slang_status, source, status, import_id, reviewed_at)
            SELECT s.language_code, s.text, s.standard_form, s.meaning_en, s.register, s.spelling_style, s.category, s.context, s.tags,
                   s.slang_status, 'import', s.status, imp.import_id, CASE WHEN s.status = 'approved' THEN now() END
            FROM src s CROSS JOIN imp RETURNING entry_id, status),
    h AS (INSERT INTO dataset_entry_history (entry_id, action, before, after)
          SELECT entry_id, 'import', NULL, jsonb_build_object('status', status) FROM ins RETURNING 1)
    SELECT imp.import_id, (SELECT count(*)::int FROM ins WHERE status = 'approved') AS approved,
           (SELECT count(*)::int FROM ins WHERE status = 'pending_review') AS pending FROM imp`;
  console.log(`  ${name}: ${report.import_id} -> ${report.approved} approved, ${report.pending} sent to review, ${rows.length - fresh.length} skipped`);
}

console.log("Fetching Wiktionary...");
await load("wiktionary-slang (CC BY-SA 4.0)", await wiktionaryRows());
console.log("Fetching Tatoeba...");
await load("tatoeba-sentences (CC BY 2.0 FR)", await tatoebaRows());

if (await vectorEnabled()) {
  console.log("Embedding approved entries (bge-m3)...");
  let total = 0;
  for (let n = -1; n !== 0; total += n) n = await embedPending(256);
  console.log(`  embedded ${total}`);
}
await pool.end();
