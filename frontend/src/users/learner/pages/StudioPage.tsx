import { useState, type ReactNode } from "react";
import { api, errMsg } from "../../../lib/axios";
import { useApi } from "../../../lib/useApi";
import type { DetectResult, Language, LaughResult, NormalizeResult, Register, SpellingStyle, TranslateResult } from "../../../interface";
import { REGISTERS, SPELLING_STYLES } from "../../../interface";
import { Button, Card, Dial, ErrorNote, Field, PageTitle, Select, Tabs, Textarea, cx, Input } from "../../../components/ui";
import Mascot from "../../../components/Mascot";
import SuggestButton from "../components/Lesson/SuggestButton";

type Tab = "translate" | "detect" | "normalize" | "laugh";
const TALKING_TO = [
  { value: "barkada", label: "👯 Barkada" }, { value: "crush", label: "💘 Crush" }, { value: "lola", label: "👵 Lola" },
  { value: "boss", label: "💼 Boss" }, { value: "customer", label: "🛍️ Customer" },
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
    <Button size="sm" variant="ghost" onClick={() => { navigator.clipboard?.writeText(text); setDone(true); setTimeout(() => setDone(false), 1200); }}>
      {done ? "Copied!" : "📋 Copy"}
    </Button>
  );
}

function Thinking({ children }: { children: ReactNode }) {
  return <div className="flex items-center gap-3 py-6 text-stone-500"><Mascot size={44} className="animate-wiggle" /><span className="font-bold">{children}</span></div>;
}

function TranslateTab({ languages }: { languages: Language[] }) {
  const [text, setText] = useState("");
  const [source, setSource] = useState("auto");
  const [target, setTarget] = useState("tl-taglish");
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
        <label className="flex items-center gap-2 text-sm font-bold text-stone-600"><input type="checkbox" checked={dated} onChange={(e) => setDated(e.target.checked)} className="h-4 w-4" /> Allow dated slang (lodi, petmalu...)</label>
        <Button size="lg" className="w-full" loading={t.loading} disabled={!text.trim()} onClick={go}>Translate</Button>
      </Card>
      <div className="space-y-3">
        <ErrorNote message={t.error} />
        {t.loading && <Thinking>Nag-iisip si Tarsi...</Thinking>}
        {!t.loading && t.data && (
          <>
            <Card className="animate-pop border-jeep-500 bg-rose-50">
              <div className="flex items-start justify-between gap-2">
                <p className="font-display text-2xl font-extrabold leading-snug">{t.data.translation}</p>
                <CopyButton text={t.data.translation} />
              </div>
            </Card>
            {t.data.alternatives.length > 0 && (
              <Card><p className="mb-2 text-xs font-extrabold uppercase text-stone-500">Other ways to say it</p>
                <ul className="space-y-1.5">{t.data.alternatives.map((a) => <li key={a} className="flex items-center justify-between gap-2 font-bold">{a}<CopyButton text={a} /></li>)}</ul></Card>
            )}
            {t.data.notes.length > 0 && (
              <Card><p className="mb-2 text-xs font-extrabold uppercase text-stone-500">Bakit ganito?</p>
                <ul className="ml-5 list-disc space-y-1 text-sm text-stone-700">{t.data.notes.map((n) => <li key={n}>{n}</li>)}</ul></Card>
            )}
            <SuggestButton languageCode={target} context={`Translator Studio (${register}, ${spelling}, to ${talkingTo}): "${text}"`} original={t.data.translation} />
          </>
        )}
        {!t.loading && !t.data && !t.error && (
          <Card className="flex items-center gap-3 bg-sun-50"><Mascot size={56} /><p className="text-stone-600">Type something, set the dials, and I'll say it the way people actually talk.</p></Card>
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
    parts.push(<mark key={key++} title={s.why} className="rounded bg-rose-200 px-0.5">{rest.slice(i, i + s.text.length)}</mark>);
    rest = rest.slice(i + s.text.length);
  }
  parts.push(rest);
  return parts;
}

function DetectTab({ languages }: { languages: Language[] }) {
  const [text, setText] = useState("");
  const [lang, setLang] = useState("tl-taglish");
  const d = useAi<DetectResult>();
  const [checked, setChecked] = useState("");
  const score = d.data?.score ?? 0;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="space-y-3">
        <p className="text-sm text-stone-600">Paste a caption, a message, or an AI translation. We'll tell you if it sounds like a real person or a robot.</p>
        <Textarea aria-label="Text to check" value={text} onChange={(e) => setText(e.target.value)} className="min-h-36" placeholder="Ako ay nagagalak na makilala ka." maxLength={1500} />
        <Field label="Language"><Select value={lang} onChange={(e) => setLang(e.target.value)}>{languages.filter((l) => l.status !== "coming_soon").map((l) => <option key={l.language_code} value={l.language_code}>{l.name}</option>)}</Select></Field>
        <Button size="lg" className="w-full" loading={d.loading} disabled={!text.trim()} onClick={() => { setChecked(text); d.run("/api/learner/ai/detect", { text, language_code: lang }); }}>Tunog AI ba? 🤖</Button>
      </Card>
      <div className="space-y-3">
        <ErrorNote message={d.error} />
        {d.loading && <Thinking>Pinapakinggan...</Thinking>}
        {!d.loading && d.data && (
          <>
            <Card className="animate-pop text-center">
              <p className="text-xs font-extrabold uppercase text-stone-500">Tunog Tao score</p>
              <p className={cx("font-display text-6xl font-extrabold", score >= 75 ? "text-banig-600" : score >= 45 ? "text-amber-600" : "text-jeep-600")}>{score}</p>
              <div className="mx-auto mt-2 h-3 max-w-xs overflow-hidden rounded-full bg-gradient-to-r from-jeep-500 via-sun-400 to-banig-500" aria-hidden>
                <div className="h-full border-r-4 border-ink" style={{ width: `${score}%` }} />
              </div>
              <div className="mx-auto flex max-w-xs justify-between text-xs font-bold text-stone-500"><span>🤖 Tunog AI</span><span>Tunog tao 🗣️</span></div>
              <p className="mt-2 text-xl font-extrabold">{d.data.verdict}</p>
            </Card>
            {d.data.stiff_spans.length > 0 && (
              <Card className="space-y-3">
                <p className="leading-relaxed">{highlight(checked, d.data.stiff_spans)}</p>
                <ul className="space-y-2">
                  {d.data.stiff_spans.map((s, i) => (
                    <li key={i} className="rounded-2xl bg-stone-50 p-3 text-sm">
                      <p><span className="font-bold text-jeep-600 line-through">{s.text}</span> → <span className="font-extrabold text-banig-600">{s.casual_rewrite}</span></p>
                      <p className="text-stone-600">{s.why}</p>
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
        <p className="text-sm text-stone-600">Got a cryptic text from Tita or the GC? Decode it.</p>
        <Textarea aria-label="Message to decode" value={text} onChange={(e) => setText(e.target.value)} placeholder="d na q ppnta, pgod n tlga aq" maxLength={1000} />
        <Button size="lg" className="w-full" loading={n.loading} disabled={!text.trim()} onClick={() => n.run("/api/learner/ai/normalize", { text })}>Decode 🔍</Button>
      </Card>
      <div className="space-y-3">
        <ErrorNote message={n.error} />
        {n.loading && <Thinking>Dine-decode...</Thinking>}
        {!n.loading && n.data && (
          <Card className="animate-pop space-y-3">
            <p className="text-xs font-extrabold uppercase text-sky-600">{n.data.detected_language}</p>
            <p className="font-display text-2xl font-extrabold">{n.data.standard_form}</p>
            <p className="text-stone-600">“{n.data.meaning_en}”</p>
            {n.data.tokens.length > 0 && (
              <table className="w-full text-sm">
                <thead><tr className="text-left text-xs uppercase text-stone-500"><th className="py-1">Typed</th><th>Means</th><th>Note</th></tr></thead>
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
        <Button size="lg" className="w-full" loading={l.loading} disabled={!context.trim()} onClick={() => l.run("/api/learner/ai/laugh", { context, mood })}>Translate my laugh 😂</Button>
      </Card>
      <div className="space-y-3">
        <ErrorNote message={l.error} />
        {l.loading && <Thinking>HAHAHA wait lang...</Thinking>}
        {!l.loading && l.data && (
          <Card className="animate-pop text-center">
            <p className="font-display text-5xl font-extrabold break-all">{l.data.laugh}</p>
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
    <div className="space-y-4">
      <PageTitle title="Translator Studio" subtitle="Not stiff. Not formal. The way we actually talk." />
      <Tabs value={tab} onChange={setTab} items={[
        { value: "translate", label: "🎛️ Translate" }, { value: "detect", label: "🤖 Tunog AI ba?" },
        { value: "normalize", label: "🔍 Normalizer" }, { value: "laugh", label: "😂 Laugh" },
      ]} />
      {tab === "translate" && <TranslateTab languages={languages} />}
      {tab === "detect" && <DetectTab languages={languages} />}
      {tab === "normalize" && <NormalizeTab />}
      {tab === "laugh" && <LaughTab />}
    </div>
  );
}
