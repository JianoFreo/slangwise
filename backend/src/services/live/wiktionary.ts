/** English Wiktionary (CC BY-SA 4.0): meanings and example uses of a Filipino word, looked up live. */
import { fetchJson } from "./http.js";

export interface WordInfo { word: string; partOfSpeech: string; meanings: string[]; examples: string[]; url: string }

interface Definition { definition: string; parsedExamples?: { example: string; translation?: string }[] }
type DefinitionResponse = Record<string, { partOfSpeech: string; definitions: Definition[] }[]>;

const strip = (html: string) => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

/** `wiktLang` is Wiktionary's language key: "tl" (Tagalog) or "ceb" (Cebuano). Returns null when there is no entry. */
export async function lookupWord(word: string, wiktLang: string): Promise<WordInfo | null> {
  const title = word.toLowerCase();
  const res = await fetchJson<DefinitionResponse>(`https://en.wiktionary.org/api/rest_v1/page/definition/${encodeURIComponent(title)}`, 4000);
  const senses = res?.[wiktLang];
  if (!senses?.length) return null;
  const meanings = senses.flatMap((s) => s.definitions.map((d) => strip(d.definition))).filter(Boolean).slice(0, 3);
  const examples = senses
    .flatMap((s) => s.definitions.flatMap((d) => d.parsedExamples ?? []))
    .map((e) => (e.translation ? `${strip(e.example)} = ${strip(e.translation)}` : strip(e.example)))
    .filter(Boolean)
    .slice(0, 2);
  if (!meanings.length) return null;
  return { word: title, partOfSpeech: senses[0].partOfSpeech, meanings, examples, url: `https://en.wiktionary.org/wiki/${encodeURIComponent(title)}#${wiktLang === "tl" ? "Tagalog" : "Cebuano"}` };
}
