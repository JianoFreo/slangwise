/**
 * Live real-world usage for AI prompts: looked up per request (Tatoeba sentences, Wiktionary entries),
 * never stored in the database. All lookups run in parallel and a request waits at most WAIT_MS for them;
 * a slow source is left out of that request but keeps loading into the in-memory cache for the next one,
 * so this adds at most ~1.5 s and can never break a feature.
 */
import { ENV } from "../../config/env.js";
import { searchSentences, type SentencePair } from "./tatoeba.js";
import { lookupWord, type WordInfo } from "./wiktionary.js";

export interface LiveSource { label: string; url: string }

/** How long a request waits for live data. Slower lookups keep running and fill the cache for next time. */
const WAIT_MS = 1500;
const withDeadline = <T>(p: Promise<T>, fallback: T) =>
  Promise.race([p, new Promise<T>((resolve) => setTimeout(() => resolve(fallback), WAIT_MS))]);
export interface LiveUsage { prompt: string; sources: LiveSource[] }

// dataset language -> Tatoeba language / Wiktionary section
const TATOEBA: Record<string, string> = { "tl-taglish": "tgl", "tl-casual": "tgl", "fil-formal": "tgl", ceb: "ceb", ilo: "ilo", hil: "hil", pam: "pam", war: "war", bik: "bcl" };
const WIKT: Record<string, string> = { "tl-taglish": "tl", "tl-casual": "tl", "fil-formal": "tl", ceb: "ceb", ilo: "ilo", hil: "hil", pam: "pam", war: "war", bik: "bcl" };

const EN_STOP = new Set(("a an the i im i'm me my you your yours he she it we they them us our their is am are was were be been being do does did " +
  "have has had will would can could should shall may might must to of in on at for from with by about as into over after before " +
  "and or but if so not no yes this that these those there here what which who whom whose when where why how all any some just " +
  "very really too also than then now up down out off again more most much many get got go going gonna wanna let lets let's ok okay").split(" "));
// common Tagalog/Cebuano function words: looking these up teaches the model nothing new
const FIL_STOP = new Set(("ako ka ko mo siya sya niya nya tayo kami kayo sila natin namin ninyo nila akin iyo kanya ang ng mga sa si ni kay na pa " +
  "lang naman ba po opo yung iyong yun iyan yan ito ire dito diyan dyan doon dun at o pero kasi kaya din rin daw raw nga man ha " +
  "hindi di wala may meron ano sino saan kailan bakit paano pano mag nag ug sa ang ni og kay ba nga ra pud jud gyud ko ka ta kita").split(" "));

function keywords(text: string, stop: Set<string>, max: number) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const w of text.toLowerCase().match(/[\p{L}'-]+/gu) ?? []) {
    const word = w.replace(/^'+|'+$/g, "");
    if (word.length < 3 || stop.has(word) || seen.has(word)) continue;
    seen.add(word);
    out.push(word);
  }
  // longer words carry more meaning; keep the first `max` of those
  return out.sort((a, b) => b.length - a.length).slice(0, max);
}

/**
 * @param text the user's text
 * @param languageCode the dataset language being practised (tl-taglish, ceb, ...)
 * @param textIsTarget true when `text` is already in that language (chat, grading, human check);
 *                     false when it's English being translated into it
 */
export async function liveUsage(text: string, languageCode: string, textIsTarget: boolean): Promise<LiveUsage> {
  const tLang = TATOEBA[languageCode] ?? "tgl";
  const wLang = WIKT[languageCode] ?? "tl";
  const small = ENV.AI_PROVIDER === "ollama"; // small local models have little room in their context
  const perWord = small ? 1 : 2;

  let sentences: Promise<SentencePair[]>[] = [];
  let words: Promise<WordInfo | null>[] = [];
  if (textIsTarget) {
    const ks = keywords(text, FIL_STOP, small ? 2 : 3);
    words = ks.map((k) => withDeadline(lookupWord(k, wLang), null));
    // Tatoeba is slow and queued, so one search per request: the most meaningful (longest) word
    sentences = ks.slice(0, 1).map((k) => withDeadline(searchSentences(k, tLang, "eng", perWord), []));
  } else {
    sentences = keywords(text, EN_STOP, 1).map((k) => withDeadline(searchSentences(k, "eng", tLang, perWord), []));
  }
  const [sentenceLists, wordInfos] = await Promise.all([Promise.all(sentences), Promise.all(words)]);

  const pairs = dedupe(sentenceLists.flat(), (p) => p.url);
  const entries = wordInfos.filter((w): w is WordInfo => !!w);
  if (!pairs.length && !entries.length) return { prompt: "", sources: [] };

  const lines: string[] = [];
  if (entries.length) {
    lines.push("Dictionary (Wiktionary):");
    for (const w of entries) {
      lines.push(`- ${w.word} (${w.partOfSpeech.toLowerCase()}): ${w.meanings.join("; ")}${w.examples.length ? ` | e.g. ${w.examples.join(" / ")}` : ""}`);
    }
  }
  if (pairs.length) {
    lines.push("Real sentences (Tatoeba):");
    for (const p of pairs) lines.push(`- "${p.source}" = "${p.translation}"`);
  }
  const prompt = `

## Real usage, looked up live for this message
Real dictionary entries and sentences from the web. Use them for meaning and vocabulary. Tatoeba sentences are often standard or formal, so for tone and casual style follow the approved examples above.
${lines.join("\n")}`;

  const sources: LiveSource[] = [
    ...entries.map((w) => ({ label: `Wiktionary: ${w.word}`, url: w.url })),
    ...pairs.map((p) => ({ label: `Tatoeba: "${p.translation.length > 40 ? `${p.translation.slice(0, 40)}...` : p.translation}"`, url: p.url })),
  ];
  return { prompt, sources };
}

function dedupe<T>(items: T[], key: (t: T) => string) {
  const seen = new Set<string>();
  return items.filter((i) => (seen.has(key(i)) ? false : (seen.add(key(i)), true)));
}
