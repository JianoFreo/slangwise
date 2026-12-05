import SpeakButton from "../../../components/SpeakButton";
import { useState, type ReactNode } from "react";
import { api, errMsg } from "../../../lib/axios";
import { useApi } from "../../../lib/useApi";
import type { DetectResult, Language, LaughResult, NormalizeResult, Register, SpellingStyle, TranslateResult } from "../../../interface";
import { REGISTERS, SPELLING_STYLES } from "../../../interface";
import { Button, Card, CountUp, Dial, ErrorNote, Field, PageTitle, Pill, Select, Tabs, Textarea, cx, Input, Loading, toast } from "../../../components/ui";
import Mascot from "../../../components/Mascot";
import { Bot, Check, Copy, Laugh, Languages, ScanSearch, SearchCode, Sparkles, UserRound } from "lucide-react";
import SuggestButton from "../components/Lesson/SuggestButton";
import { currentUser } from "../../../lib/session";
import { useLearner } from "../Learner";

type Tab = "translate" | "detect" | "normalize" | "laugh";
const TALKING_TO = [
  { value: "barkada", label: "Friends" }, { value: "crush", label: "Crush" }, { value: "lola", label: "Grandparent" },
  { value: "boss", label: "Boss" }, { value: "customer", label: "Customer" },
] as const;

function useAi<T>() {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const run = async (url: string, body: unknown) => {
    setLoading(true); setError(null);
    try { setData((await api.post<T>(url, body)).data); } catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
  };
  return { data, error, loading, run };
}

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button size="sm" variant="ghost" aria-label={done ? "Copied" : "Copy"} onClick={() => { navigator.clipboard?.writeText(text); setDone(true); toast.success("Copied to clipboard"); setTimeout(() => setDone(false), 1400); }}>
      {done ? <Check className="animate-bounce-in text-emerald-600" aria-hidden /> : <Copy aria-hidden />}
    </Button>
  );
}

function Thinking({ children }: { children: ReactNode }) {
  return (
    <Card className="space-y-3" aria-busy="true">
      <div className="flex items-center gap-3 text-sm font-medium text-stone-500"><Mascot size={32} /><span>{children}</span><span className="ml-auto flex gap-1" aria-hidden>{[0, 1, 2].map((i) => <span key={i} className="size-1.5 animate-bounce rounded-full bg-brand-400" style={{ animationDelay: `${i * 120}ms` }} />)}</span></div>
      <div className="skeleton h-7 w-4/5" /><div className="skeleton h-4 w-3/5" />
    </Card>
  );
}

/** The learner's chosen language when it's open, else Taglish. */
function useLearningLanguage(languages: Language[]) {
  const code = useLearner().profile?.user.learning_language ?? currentUser()?.learning_language;
  const open = languages.find((l) => l.language_code === code && l.status !== "coming_soon");
  return open ? open.language_code : "tl-taglish";
}

function TranslateTab({ languages }: { languages: Language[] }) {
  const [text, setText] = useState("");
  const [source, setSource] = useState("auto");
  const [target, setTarget] = useState(useLearningLanguage(languages));
  const [register, setRegister] = useState<Register>("taglish");
  const [spelling, setSpelling] = useState<SpellingStyle>("casual_chat");
  const [talkingTo, setTalkingTo] = useState<string>("barkada");
  const [dated, setDated] = useState(false);
  const t = useAi<TranslateResult>();
  const go = () => text.trim() && t.run("/api/learner/ai/translate", { text, source_lang: source, target_language: target, register, spelling_style: spelling, talking_to: talkingTo, include_dated: dated });
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="space-y-4">
        <Textarea aria-label="Text to translate" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} className="min-h-32 text-lg"
          placeholder="I'm not going anymore, I'm really tired" onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) go(); }} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="From"><Select value={source} onChange={(e) => setSource(e.target.value)}><option value="auto">Auto-detect</option><option value="en">English</option><option value="tl">Tagalog</option><option value="ceb">Bisaya</option></Select></Field>
          <Field label="To">
            <Select value={target} onChange={(e) => setTarget(e.target.value)}>
              {languages.filter((l) => l.status !== "coming_soon").map((l) => <option key={l.language_code} value={l.language_code}>{l.name}</option>)}
            </Select>
          </Field>
        </div>
        <Dial label="Register" value={register} onChange={setRegister} items={REGISTERS} />
        <Dial label="Spelling style" value={spelling} onChange={setSpelling} items={SPELLING_STYLES} />
        <Dial label="Talking to" value={talkingTo} onChange={setTalkingTo} items={[...TALKING_TO]} />
        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-stone-600"><input type="checkbox" checked={dated} onChange={(e) => setDated(e.target.checked)} className="size-4 accent-brand-600" /> Allow older slang (lodi, petmalu...)</label>
        <Button size="lg" className="w-full" loading={t.loading} disabled={!text.trim()} onClick={go}><Sparkles aria-hidden />Translate<kbd className="ml-1 hidden rounded bg-white/15 px-1.5 py-0.5 text-[11px] font-medium sm:inline">Ctrl Enter</kbd></Button>
      </Card>
      <div className="space-y-3">
        <ErrorNote message={t.error} />
        {t.loading && <Thinking>Translating</Thinking>}
        {!t.loading && t.data && (
          <>
            <Card className="animate-pop border-brand-200 bg-brand-50/60 ring-4 ring-brand-500/10">
              <div className="flex items-start justify-between gap-2">
                <p className="font-display text-2xl font-bold leading-snug">{t.data.translation}</p>
                <span className="flex shrink-0"><SpeakButton text={t.data.translation} languageCode={target} /><CopyButton text={t.data.translation} /></span>
              </div>
            </Card>
            {t.data.alternatives.length > 0 && (
              <Card className="animate-fade-up"><p className="mb-2 text-sm font-medium text-stone-500">Other ways to say it</p>
                <ul className="divide-y divide-stone-100">{t.data.alternatives.map((a) => <li key={a} className="flex items-center justify-between gap-2 py-1.5 font-medium">{a}<CopyButton text={a} /></li>)}</ul></Card>
            )}
            {(t.data.notes.length > 0 || (t.data.sources?.length ?? 0) > 0) && (
              <Card className="animate-fade-up"><p className="mb-2 text-sm font-medium text-stone-500">Why this phrasing</p>
                {t.data.notes.length > 0 && <ul className="ml-5 list-disc space-y-1 text-sm text-stone-700">{t.data.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
                {(t.data.sources?.length ?? 0) > 0 && (
                  <div className="mt-3 border-t border-stone-100 pt-3">
                    <p className="mb-1.5 text-xs font-medium text-stone-500">Real usage looked up for this translation</p>
                    <ul className="flex flex-wrap gap-1.5">
                      {t.data.sources!.map((s) => (
                        <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="inline-block rounded-full bg-stone-100 px-2.5 py-1 text-xs text-stone-600 transition hover:bg-stone-200 hover:text-ink">{s.label}</a></li>
                      ))}
                    </ul>
                    <p className="mt-1.5 text-[11px] text-stone-400">From Wiktionary (CC BY-SA 4.0) and Tatoeba (CC BY 2.0 FR).</p>
                  </div>
                )}
              </Card>
            )}
            <SuggestButton languageCode={target} context={`Translator Studio (${register}, ${spelling}, to ${talkingTo}): "${text}"`} original={t.data.translation} />
          </>
        )}
        {!t.loading && !t.data && !t.error && (
          <div className="flex h-full min-h-48 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-stone-300 p-6 text-center"><Mascot size={56} /><p className="max-w-xs text-sm text-stone-500">Type something, pick a tone, and see how people would actually say it.</p></div>
        )}
      </div>
    </div>
  );
}

function highlight(text: string, spans: DetectResult["stiff_spans"]) {
  const parts: ReactNode[] = [];
  let rest = text;
  let key = 0;
  for (const s of spans) {
    const i = rest.toLowerCase().indexOf(s.text.toLowerCase());
    if (i < 0 || !s.text) continue;
    parts.push(rest.slice(0, i));
    parts.push(<mark key={key++} title={s.why} className="rounded bg-rose-100 px-0.5 text-rose-900 underline decoration-rose-400 decoration-wavy underline-offset-4">{rest.slice(i, i + s.text.length)}</mark>);
    rest = rest.slice(i + s.text.length);
  }
  parts.push(rest);
  return parts;
}

function DetectTab({ languages }: { languages: Language[] }) {
  const [text, setText] = useState("");
  const [lang, setLang] = useState(useLearningLanguage(languages));
  const d = useAi<DetectResult>();
  const [checked, setChecked] = useState("");
  const score = d.data?.score ?? 0;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="space-y-3">
        <p className="text-sm text-stone-500">Paste a caption, a message or an AI translation. We'll tell you whether it sounds human or machine-written.</p>
        <Textarea aria-label="Text to check" value={text} onChange={(e) => setText(e.target.value)} className="min-h-36" placeholder="Ako ay nagagalak na makilala ka." maxLength={1500} />
        <Field label="Language"><Select value={lang} onChange={(e) => setLang(e.target.value)}>{languages.filter((l) => l.status !== "coming_soon").map((l) => <option key={l.language_code} value={l.language_code}>{l.name}</option>)}</Select></Field>
        <Button size="lg" className="w-full" loading={d.loading} disabled={!text.trim()} onClick={() => { setChecked(text); d.run("/api/learner/ai/detect", { text, language_code: lang }); }}><ScanSearch aria-hidden />Check it</Button>
      </Card>
      <div className="space-y-3">
        <ErrorNote message={d.error} />
        {d.loading && <Thinking>Analysing</Thinking>}
        {!d.loading && d.data && (
          <>
            <Card className="animate-pop text-center">
              <p className="text-sm font-medium text-stone-500">Human score</p>
              <p className={cx("font-display text-6xl font-bold", score >= 75 ? "text-emerald-600" : score >= 45 ? "text-amber-600" : "text-rose-600")}><CountUp value={score} /></p>
              <div className="relative mx-auto mt-4 h-2.5 max-w-xs rounded-full bg-linear-to-r from-rose-400 via-amber-300 to-emerald-400" aria-hidden>
                <span className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-ink shadow-lift transition-[left] duration-700 ease-[var(--ease-out-soft)]" style={{ left: `${score}%` }} />
              </div>
              <div className="mx-auto mt-2 flex max-w-xs justify-between text-xs font-medium text-stone-500"><span className="inline-flex items-center gap-1"><Bot className="size-3.5" aria-hidden />Machine</span><span className="inline-flex items-center gap-1">Human<UserRound className="size-3.5" aria-hidden /></span></div>
              <p className="mt-4 text-lg font-semibold">{d.data.verdict}</p>
            </Card>
            {d.data.stiff_spans.length > 0 && (
              <Card className="space-y-3">
                <p className="leading-relaxed">{highlight(checked, d.data.stiff_spans)}</p>
                <ul className="space-y-2">
                  {d.data.stiff_spans.map((s, i) => (
                    <li key={i} className="rounded-xl bg-stone-50 p-3 text-sm ring-1 ring-stone-200">
                      <p className="flex flex-wrap items-center gap-1.5"><span className="font-medium text-rose-700 line-through">{s.text}</span><span aria-hidden className="text-stone-400">to</span><span className="font-semibold text-emerald-700">{s.casual_rewrite}</span></p>
                      <p className="mt-1 text-stone-500">{s.why}</p>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function NormalizeTab() {
  const [text, setText] = useState("");
  const n = useAi<NormalizeResult>();
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="space-y-3">
        <p className="text-sm text-stone-500">Got a cryptic text message? Paste it and get the plain version.</p>
        <Textarea aria-label="Message to decode" value={text} onChange={(e) => setText(e.target.value)} placeholder="d na q ppnta, pgod n tlga aq" maxLength={1000} />
        <Button size="lg" className="w-full" loading={n.loading} disabled={!text.trim()} onClick={() => n.run("/api/learner/ai/normalize", { text })}><SearchCode aria-hidden />Decode</Button>
      </Card>
      <div className="space-y-3">
        <ErrorNote message={n.error} />
        {n.loading && <Thinking>Decoding</Thinking>}
        {!n.loading && n.data && (
          <Card className="animate-pop space-y-3">
            <Pill tone="brand">{n.data.detected_language}</Pill>
            <p className="font-display text-2xl font-bold">{n.data.standard_form}</p>
            <p className="text-stone-600">“{n.data.meaning_en}”</p>
            {n.data.tokens.length > 0 && (
              <table className="w-full text-sm">
                <thead><tr className="text-left text-xs font-medium text-stone-500"><th className="py-1">Typed</th><th>Means</th><th>Note</th></tr></thead>
                <tbody>{n.data.tokens.map((t, i) => <tr key={i} className="border-t border-stone-100"><td className="py-1.5 font-mono font-bold">{t.original}</td><td className="font-bold">{t.normalized}</td><td className="text-stone-500">{t.note}</td></tr>)}</tbody>
              </table>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}

const MOODS = ["dying of laughter", "awkward", "shy / asking a favor", "polite", "sarcastic", "kilig", "crying but funny"];
function LaughTab() {
  const [context, setContext] = useState("");
  const [mood, setMood] = useState(MOODS[0]);
  const l = useAi<LaughResult>();
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="space-y-3">
        <Field label="What happened?"><Input value={context} onChange={(e) => setContext(e.target.value)} placeholder="My tita posted our childhood photo" maxLength={500} /></Field>
        <Dial label="Mood" value={mood} onChange={setMood} items={MOODS.map((m) => ({ value: m, label: m }))} />
        <Button size="lg" className="w-full" loading={l.loading} disabled={!context.trim()} onClick={() => l.run("/api/learner/ai/laugh", { context, mood })}><Laugh aria-hidden />Translate my laugh</Button>
      </Card>
      <div className="space-y-3">
        <ErrorNote message={l.error} />
        {l.loading && <Thinking>Thinking</Thinking>}
        {!l.loading && l.data && (
          <Card className="animate-pop text-center">
            <p className="font-display text-5xl font-bold break-all">{l.data.laugh}</p>
            <p className="mt-3 text-stone-600">{l.data.meaning}</p>
            <div className="mt-2"><CopyButton text={l.data.laugh} /></div>
          </Card>
        )}
      </div>
    </div>
  );
}

export default function StudioPage() {
  const [tab, setTab] = useState<Tab>("translate");
  const langs = useApi<{ languages: Language[] }>("/api/public/languages");
  const languages = langs.data?.languages ?? [];
  return (
    <div className="space-y-5">
      <PageTitle title="Translator Studio" subtitle="Translate, check and decode everyday Filipino." />
      <Tabs value={tab} onChange={setTab} items={[
        { value: "translate", label: <><Languages aria-hidden />Translate</> }, { value: "detect", label: <><ScanSearch aria-hidden />Human check</> },
        { value: "normalize", label: <><SearchCode aria-hidden />Decoder</> }, { value: "laugh", label: <><Laugh aria-hidden />Laughs</> },
      ]} />
      {/* wait for languages so the tabs start on the learner's own language */}
      {langs.loading ? <Loading /> : <div key={tab} className="animate-fade-up">
      {tab === "translate" && <TranslateTab languages={languages} />}
      {tab === "detect" && <DetectTab languages={languages} />}
      {tab === "normalize" && <NormalizeTab />}
      {tab === "laugh" && <LaughTab />}
      </div>}
    </div>
  );
}
