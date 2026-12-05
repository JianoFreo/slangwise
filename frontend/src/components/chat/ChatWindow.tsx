import SpeakButton from "../SpeakButton";
import { play } from "../../lib/sfx";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { api, errMsg } from "../../lib/axios";
import type { ChatMessage, ChatSession, LessonCompleteResult } from "../../interface";
import { Button, Card, CountUp, ErrorNote, Loading, Pill, ScoreChip, cx } from "../ui";
import Mascot from "../Mascot";
import Confetti from "../Confetti";
import { Avatar } from "../CourseCover";
import { ArrowLeft, ArrowUp, BookX, Flag, GraduationCap, Lightbulb, RotateCcw, ThumbsUp } from "lucide-react";

interface FinishResult { final_score: number; passed: boolean; summary: string; status: string; lesson_result: LessonCompleteResult | null }

function UserBubble({ m }: { m: ChatMessage }) {
  const [open, setOpen] = useState(false);
  const f = m.feedback;
  return (
    <div className="flex flex-col items-end gap-1">
      <div className={cx("max-w-[85%] animate-fade-up rounded-2xl rounded-br-md bg-brand-600 px-4 py-2.5 text-white shadow-soft", m.id < 0 && "opacity-70")}>{m.text}</div>
      {f && (
        <div className="flex max-w-[85%] flex-col items-end gap-1">
          <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex animate-fade-in items-center gap-1.5 rounded-full py-0.5 pr-2 text-xs font-medium text-stone-500 transition hover:bg-stone-100 hover:text-ink">
            <ScoreChip score={f.tunog_tao_score} /> {open ? "Hide tips" : "See tips"}
          </button>
          {open && (
            <div className="w-full animate-pop space-y-2 rounded-2xl border border-stone-200 bg-white p-3.5 text-sm shadow-soft">
              {f.what_sounded_natural && <p className="flex gap-2"><ThumbsUp className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden /><span><span className="font-semibold">Natural:</span> {f.what_sounded_natural}</span></p>}
              {f.what_sounded_textbook && <p className="flex gap-2"><BookX className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden /><span><span className="font-semibold">Too formal:</span> {f.what_sounded_textbook}</span></p>}
              {f.better_version && <p className="flex gap-2"><Lightbulb className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden /><span><span className="font-semibold">Try:</span> <span className="font-semibold text-brand-700">{f.better_version}</span></span></p>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function ChatWindow({ sessionId, onBack, onRestart }: { sessionId: string; onBack?: () => void; onRestart?: () => void }) {
  const [session, setSession] = useState<ChatSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [result, setResult] = useState<FinishResult | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSession(null); setResult(null);
    api.get<{ session: ChatSession }>(`/api/learner/chat/${sessionId}`).then((r) => setSession(r.data.session)).catch((e) => setError(errMsg(e)));
  }, [sessionId]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [session?.messages.length, sending]);

  if (!session) return error ? <ErrorNote message={error} /> : <Loading />;
  const p = session.persona;
  const userTurns = session.messages.filter((m) => m.sender === "user").length;
  const boss = session.boss;
  const minTurns = boss?.min_turns ?? 1;
  const open = session.status === "open" && !result;
  // the same score each bubble shows (feedback first); skip anything that isn't a real number, or one gap turns the average into NaN
  const scores = session.messages.flatMap((m) => {
    const s = m.feedback?.tunog_tao_score ?? m.tunog_tao_score;
    return typeof s === "number" && Number.isFinite(s) ? [s] : [];
  });
  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;

  async function send() {
    const t = text.trim();
    if (!t || !session) return;
    setSending(true); setError(null); setText("");
    const optimistic: ChatMessage = { id: -Date.now(), sender: "user", text: t, tunog_tao_score: null, feedback: null, created_at: new Date().toISOString() };
    setSession({ ...session, messages: [...session.messages, optimistic] });
    play("send");
    try {
      const { data } = await api.post<{ user_message: ChatMessage; persona_message: ChatMessage }>(`/api/learner/chat/${sessionId}/message`, { text: t });
      setSession((s) => s && { ...s, messages: [...s.messages.filter((m) => m.id !== optimistic.id), data.user_message, data.persona_message] });
      play("receive");
    } catch (e) {
      setError(errMsg(e)); setText(t);
      setSession((s) => s && { ...s, messages: s.messages.filter((m) => m.id !== optimistic.id) });
    } finally { setSending(false); }
  }
  async function finish() {
    setFinishing(true); setError(null);
    try {
      const { data } = await api.post<FinishResult>(`/api/learner/chat/${sessionId}/finish`);
      setResult(data);
      play(session?.boss ? (data.passed ? "complete" : "fail") : "complete");
      if (data.lesson_result?.new_badges?.length) setTimeout(() => play("badge"), 900);
      setSession((s) => s && { ...s, status: data.status as ChatSession["status"], final_score: data.final_score, summary: data.summary });
    } catch (e) { setError(errMsg(e)); } finally { setFinishing(false); }
  }

  const finalScore = result?.final_score ?? session.final_score;
  const summary = result?.summary ?? session.summary;
  const passed = result ? result.passed : session.status === "passed";

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-3">
      <div className="flex items-center gap-3">
        {onBack && <button onClick={onBack} aria-label="Back" className="grid size-9 shrink-0 place-items-center rounded-lg text-stone-500 transition hover:bg-stone-100 hover:text-ink"><ArrowLeft className="size-5" aria-hidden /></button>}
        <span className="relative">
          <Avatar name={p.name} size={44} />
          {open && <span aria-hidden className="absolute right-0 bottom-0 size-3 rounded-full bg-emerald-500 ring-2 ring-paper" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-semibold">{p.name} {boss && <Pill tone="rose">Final chat</Pill>}</p>
          <p className="truncate text-xs text-stone-500">{sending ? "typing..." : p.scenario}</p>
        </div>
        {avg !== null && <div className="flex flex-col items-end gap-0.5"><p className="text-[11px] text-stone-400">Average</p><ScoreChip score={avg} /></div>}
      </div>
      {boss && open && (
        <div className="flex items-center gap-3 rounded-xl bg-white px-4 py-2.5 text-xs text-stone-500 ring-1 ring-stone-200">
          <Flag className="size-4 shrink-0 text-stone-400" aria-hidden />
          <span className="flex-1">Reply at least {minTurns} times, then finish. Pass mark: {boss.pass_score}.</span>
          <span className="flex gap-1" aria-label={`${Math.min(userTurns, minTurns)} of ${minTurns} replies`}>
            {Array.from({ length: minTurns }, (_, i) => <span key={i} className={cx("h-1.5 w-4 rounded-full transition-colors", i < userTurns ? "bg-brand-500" : "bg-stone-200")} />)}
          </span>
        </div>
      )}

      <div className="min-h-[50vh] space-y-3 rounded-2xl border border-stone-200/80 bg-white p-4 shadow-soft" aria-live="polite">
        {session.messages.map((m) => m.sender === "persona" ? (
          <div key={m.id} className="flex animate-fade-up items-end gap-2">
            <Avatar name={p.name} size={28} />
            <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-stone-100 px-4 py-2.5">{m.text}</div>
            <SpeakButton text={m.text} languageCode={p.language_code} />
          </div>
        ) : <UserBubble key={m.id} m={m} />)}
        {sending && (
          <div className="flex items-end gap-2" aria-label={`${p.name} is typing`}>
            <Avatar name={p.name} size={28} />
            <div className="flex gap-1 rounded-2xl rounded-bl-md bg-stone-100 px-4 py-3.5">
              {[0, 1, 2].map((i) => <span key={i} className="size-1.5 animate-bounce rounded-full bg-stone-400" style={{ animationDelay: `${i * 140}ms` }} />)}
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>
      <ErrorNote message={error} />

      {open ? (
        <div className="sticky bottom-20 flex items-center gap-2 bg-paper/80 py-2 backdrop-blur md:bottom-2">
          <div className="flex flex-1 items-center gap-1 rounded-2xl border border-stone-200 bg-white p-1.5 pl-4 shadow-soft transition focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/15">
            <input
              autoFocus aria-label="Your message" value={text} onChange={(e) => setText(e.target.value)} maxLength={600} disabled={sending}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder={`Message ${p.name}...`} className="min-h-10 flex-1 bg-transparent outline-none placeholder:text-stone-400"
            />
            <button onClick={send} disabled={!text.trim() || sending} aria-label="Send"
              className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-600 text-white transition hover:bg-brand-700 active:scale-90 disabled:bg-stone-200 disabled:text-stone-400">
              <ArrowUp className="size-5" aria-hidden />
            </button>
          </div>
          <Button variant="secondary" onClick={finish} loading={finishing} disabled={userTurns < minTurns || sending}>Finish</Button>
        </div>
      ) : (
        <Card className={cx("animate-pop space-y-2 p-6 text-center", boss && (passed ? "border-emerald-200 bg-emerald-50" : "border-rose-200 bg-rose-50"))}>
          {boss && passed && <Confetti />}
          <Mascot size={80} mood={!boss || passed ? "happy" : "sad"} className="mx-auto" />
          {finalScore !== null && <p className="font-display text-5xl font-bold"><CountUp value={finalScore} /></p>}
          <p className="font-display text-2xl font-bold">{boss ? (passed ? "You passed the final chat" : "So close. Try again?") : "Chat finished"}</p>
          {summary && <p className="text-stone-600">{summary}</p>}
          {result?.lesson_result && result.lesson_result.xp_earned > 0 && <p className="font-semibold text-amber-700">+{result.lesson_result.xp_earned} XP</p>}
          {result?.lesson_result?.certificate && (
            <Link to={`/cert/${result.lesson_result.certificate.certificate_id}`}><Button variant="success" className="mt-2"><GraduationCap aria-hidden />{result.lesson_result.certificate.title}</Button></Link>
          )}
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {onRestart && <Button onClick={onRestart}><RotateCcw aria-hidden />{boss && !passed ? "Try again" : "New chat"}</Button>}
            {onBack && <Button variant="secondary" onClick={onBack}>Back</Button>}
          </div>
        </Card>
      )}
    </div>
  );
}
