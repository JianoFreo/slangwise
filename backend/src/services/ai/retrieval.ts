import { ENV } from "../../config/env.js";
import { sql } from "../../config/db.js";
import { queryVector, vectorEnabled } from "./embeddings.js";

export interface RetrievedEntry {
  entry_id: string;
  language_code: string;
  text: string;
  standard_form: string | null;
  meaning_en: string | null;
  register: string;
  spelling_style: string;
  category: string;
  context: string | null;
  slang_status: string;
  score: number;
}

export interface RetrievalQuery {
  query: string;
  languageCode?: string | null; // null = all live/beta languages (e.g. the normalizer)
  register?: string;
  spellingStyle?: string;
  categories?: string[];
  includeDated?: boolean;
  limit?: number;
}

const words = (s: string) => [...new Set(s.toLowerCase().match(/[\p{L}\p{N}'-]+/gu) ?? [])].filter((w) => w.length > 1).slice(0, 40);

/**
 * Pulls the most relevant APPROVED dataset entries for a prompt.
 * Ranking = trigram similarity to text / meaning / standard form (spelling), plus semantic similarity of
 * bge-m3 embeddings when available (meaning: "I'm so tired" finds "pagod na ko"), plus boosts for the requested
 * register, spelling style and category, plus tag overlap. Rejected, stale, draft and pending entries
 * are never returned; dated slang only when explicitly requested.
 */
export async function retrieveEntries(q: RetrievalQuery): Promise<RetrievedEntry[]> {
  const ws = words(q.query);
  const vec = (await vectorEnabled()) ? await queryVector(q.query) : null;
  const semantic = vec ? `+ CASE WHEN embedding IS NULL THEN 0 ELSE GREATEST(0, 1 - (embedding <=> $9::vector) - 0.35) * 1.4 END` : "";
  const rows = await sql.query(
    `SELECT entry_id, language_code, text, standard_form, meaning_en, register, spelling_style, category, context, slang_status,
       ( GREATEST(similarity(text, $1), word_similarity($1, text),
                  similarity(COALESCE(meaning_en, ''), $1), word_similarity($1, COALESCE(meaning_en, '')),
                  similarity(COALESCE(standard_form, ''), $1), word_similarity($1, COALESCE(standard_form, '')))
         + CASE WHEN tags && $2::text[] THEN 0.25 ELSE 0 END
         + CASE WHEN lower(text) = ANY($2::text[]) OR lower(COALESCE(standard_form, '')) = ANY($2::text[]) THEN 0.35 ELSE 0 END
         + CASE WHEN spelling_style = $3 THEN 0.2 ELSE 0 END
         + CASE WHEN register = $4 THEN 0.12 ELSE 0 END
         + CASE WHEN category = ANY($5::text[]) THEN 0.15 ELSE 0 END
         + COALESCE(naturalness_score, 50) / 1000.0
         ${semantic}
       )::float AS score
     FROM dataset_entries
     WHERE status = 'approved'
       AND ($6::text IS NULL OR language_code = $6)
       AND ($6::text IS NOT NULL OR language_code IN (SELECT language_code FROM languages WHERE status <> 'coming_soon'))
       AND (slang_status <> 'dated' OR $7::boolean)
     ORDER BY score DESC, entry_id
     LIMIT $8`,
    [q.query, ws, q.spellingStyle ?? "", q.register ?? "", q.categories ?? [], q.languageCode ?? null, !!q.includeDated, ENV.AI_PROVIDER === "ollama" ? Math.min(q.limit ?? 24, 8) : q.limit ?? 24, ...(vec ? [vec] : [])],
  );
  return rows as RetrievedEntry[];
}

/**
 * Always-on style anchors: a few approved spelling variants in the requested style.
 * Laughs and emoji-only entries are left out: they teach no spelling, and as fixed examples in every
 * prompt the model copied them into every reply (the "😭😭😭" in every Gen Z message).
 */
export async function styleAnchors(languageCode: string, spellingStyle: string, limit = ENV.AI_PROVIDER === "ollama" ? 3 : 8): Promise<RetrievedEntry[]> {
  if (spellingStyle === "standard") return [];
  const rows = await sql`SELECT entry_id, language_code, text, standard_form, meaning_en, register, spelling_style, category, context, slang_status, 0::float AS score
                         FROM dataset_entries WHERE status = 'approved' AND language_code = ${languageCode}
                           AND spelling_style = ${spellingStyle} AND slang_status <> 'dated'
                           AND category <> 'laugh' AND text ~ '[[:alpha:]]'
                         ORDER BY naturalness_score DESC NULLS LAST, entry_id LIMIT ${limit}`;
  return rows as RetrievedEntry[];
}

export function mergeEntries(...lists: RetrievedEntry[][]): RetrievedEntry[] {
  const seen = new Set<string>();
  return lists.flat().filter((e) => (seen.has(e.entry_id) ? false : (seen.add(e.entry_id), true)));
}

/** Renders entries as few-shot ground truth for the prompt. */
export function formatEntries(entries: RetrievedEntry[]): string {
  if (!entries.length) return "(no approved examples matched)";
  return entries
    .map((e) => {
      const bits = [
        `"${e.text}"`,
        e.standard_form && e.standard_form !== e.text ? `standard: "${e.standard_form}"` : null,
        e.meaning_en ? `means: ${e.meaning_en}` : null,
        `[${e.category}; register=${e.register}; spelling=${e.spelling_style}${e.slang_status !== "na" ? `; slang=${e.slang_status}` : ""}]`,
        e.context ? `context: ${e.context}` : null,
      ].filter(Boolean);
      return `- ${e.entry_id}: ${bits.join(" | ")}`;
    })
    .join("\n");
}
