/** Tatoeba (CC BY 2.0 FR): real sentences with translations, searched live. */
import { fetchJson } from "./http.js";

export interface SentencePair { source: string; translation: string; url: string }

// Tatoeba stalls when one client sends several searches at once (three parallel searches all ran past 8 s,
// while one at a time each took 2-3 s), so searches go through a queue, one at a time.
let queue: Promise<unknown> = Promise.resolve();
function oneAtATime<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => {});
  return run;
}

interface TatoebaSentence { id: number; text: string; lang: string; translations?: { text: string; lang: string }[][] }
interface TatoebaSearch { results?: TatoebaSentence[] }

/**
 * Sentences in `from` that contain `word`, with their `to` translation.
 * e.g. from "eng" to "tgl", word "tired" -> "You seem tired." / "Mukha kang pagod."
 */
export async function searchSentences(word: string, from: string, to: string, limit = 3): Promise<SentencePair[]> {
  const url = `https://tatoeba.org/en/api_v0/search?from=${from}&to=${to}&query=${encodeURIComponent(word)}&orphans=no&unapproved=no`;
  // Tatoeba often takes 2-7 s: give the fetch room to finish so its answer lands in the cache, even
  // when the caller has already moved on (see the deadline in live/index.ts)
  const res = await oneAtATime(() => fetchJson<TatoebaSearch>(url, 8000));
  const out: SentencePair[] = [];
  for (const s of res?.results ?? []) {
    const t = (s.translations ?? []).flat().find((x) => x.lang === to);
    if (t && s.text.length <= 140) out.push({ source: s.text, translation: t.text, url: `https://tatoeba.org/en/sentences/show/${s.id}` });
    if (out.length >= limit) break;
  }
  return out;
}
