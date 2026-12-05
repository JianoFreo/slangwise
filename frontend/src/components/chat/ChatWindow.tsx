import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { api, errMsg } from "../../lib/axios";
import type { ChatMessage, ChatSession, LessonCompleteResult } from "../../interface";
import { Button, Card, ErrorNote, Loading, ScoreChip, cx } from "../ui";
import Mascot from "../Mascot";

interface FinishResult { final_score: number; passed: boolean; summary: string; status: string; lesson_result: LessonCompleteResult | null }

function UserBubble({ m }: { m: ChatMessage }) {
  const [open, setOpen] = useState(false);
  const f = m.feedback;
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="max-w-[85%] rounded-3xl rounded-br-md bg-brand-500 px-4 py-2.5 text-white">{m.text}</div>
      {f && (
        <div className="flex max-w-[85%] flex-col items-end gap-1">
          <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex items-center gap-1.5 text-xs font-bold text-stone-500 hover:text-ink">
            <ScoreChip score={f.tunog_tao_score} /> {open ? "Hide tips" : "Better version?"}
          </button>
          {open && (
            <div className="animate-pop w-full space-y-1 rounded-2xl border-2 border-stone-200 bg-white p-3 text-sm">
              {f.what_sounded_natural && <p><span className="font-semibold text-emerald-600">👍 Natural:</span> {f.what_sounded_natural}</p>}
              {f.what_sounded_textbook && <p><span className="font-semibold text-brand-700">📕 Textbook:</span> {f.what_sounded_textbook}</p>}
              {f.better_version && <p><span className="font-semibold text-brand-600">🗣️ Try:</span> <span className="font-bold">{f.better_version}</span></p>}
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
  const scores = session.messages.flatMap((m) => (m.tunog_tao_score !== null ? [m.tunog_tao_score] : []));
  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;

  async function send() {
    const t = text.trim();
    if (!t || !session) return;
    setSending(true); setError(null); setText("");
    const optimistic: ChatMessage = { id: -Date.now(), sender: "user", text: t, tunog_tao_score: null, feedback: null, created_at: new Date().toISOString() };
    setSession({ ...session, messages: [...session.messages, optimistic] });
    try {
      const { data } = await api.post<{ user_message: ChatMessage; persona_message: ChatMessage }>(`/api/learner/chat/${sessionId}/message`, { text: t });
      setSession((s) => s && { ...s, messages: [...s.messages.filter((m) => m.id !== optimistic.id), data.user_message, data.persona_message] });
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
      setSession((s) => s && { ...s, status: data.status as ChatSession["status"], final_score: data.final_score, summary: data.summary });
    } catch (e) { setError(errMsg(e)); } finally { setFinishing(false); }
  }

  const finalScore = result?.final_score ?? session.final_score;
  const summary = result?.summary ?? session.summary;
  const passed = result ? result.passed : session.status === "passed";

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-3">
      <Card className="flex items-center gap-3 p-3">
        {onBack && <button onClick={onBack} aria-label="Back" className="text-xl font-bold text-stone-400 hover:text-ink">←</button>}
        <span className="text-4xl" aria-hidden>{p.avatar_emoji}</span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{p.name} {boss && <span className="ml-1 rounded-full bg-brand-600 px-2 py-0.5 text-xs text-white">BOSS</span>}</p>
          <p className="truncate text-xs text-stone-500">{p.scenario}</p>
        </div>
        {avg !== null && <div className="text-right"><p className="text-[10px] font-bold uppercase text-stone-400">avg</p><ScoreChip score={avg} /></div>}
      </Card>
      {boss && open && (
        <p className="text-center text-xs font-bold text-stone-500">Reply at least {minTurns} times ({Math.min(userTurns, minTurns)}/{minTurns}), then tap Finish. Pass mark: {boss.pass_score}.</p>
      )}

      <div className="min-h-[45vh] space-y-3 rounded-3xl bg-gradient-to-b from-brand-50 to-white p-3" aria-live="polite">
        {session.messages.map((m) => m.sender === "persona" ? (
          <div key={m.id} className="flex items-end gap-2">
            <span className="text-2xl" aria-hidden>{p.avatar_emoji}</span>
            <div className="max-w-[85%] rounded-3xl rounded-bl-md bg-white px-4 py-2.5 shadow-sm">{m.text}</div>
          </div>
        ) : <UserBubble key={m.id} m={m} />)}
        {sending && <div className="flex items-center gap-2 text-sm text-stone-400"><span className="text-2xl">{p.avatar_emoji}</span> typing...</div>}
        <div ref={endRef} />
      </div>
      <ErrorNote message={error} />

      {open ? (
        <div className="sticky bottom-20 flex gap-2 rounded-3xl bg-paper py-1 md:bottom-2">
          <input
            aria-label="Your message" value={text} onChange={(e) => setText(e.target.value)} maxLength={600} disabled={sending}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder={`Reply to ${p.name}...`} className="min-h-12 flex-1 rounded-2xl border-2 border-stone-200 bg-white px-4 outline-none focus:border-brand-500"
          />
          <Button onClick={send} disabled={!text.trim()} loading={sending} aria-label="Send">Send</Button>
          <Button variant="secondary" onClick={finish} loading={finishing} disabled={userTurns < minTurns || sending}>Finish</Button>
        </div>
      ) : (
        <Card className={cx("animate-pop space-y-2 text-center", boss && (passed ? "border-emerald-500 bg-emerald-50" : "border-brand-600 bg-rose-50"))}>
          <Mascot size={80} mood={!boss || passed ? "happy" : "sad"} className="mx-auto" />
          {finalScore !== null && <p className="font-display text-5xl font-bold">{finalScore}</p>}
          <p className="font-display text-2xl font-bold">{boss ? (passed ? "Panalo! Boss defeated 🥊" : "Talo... pero konti na lang!") : "Chat finished"}</p>
          {summary && <p className="text-stone-600">{summary}</p>}
          {result?.lesson_result && result.lesson_result.xp_earned > 0 && <p className="font-bold text-amber-700">+{result.lesson_result.xp_earned} XP</p>}
          {result?.lesson_result?.certificate && (
            <Link to={`/cert/${result.lesson_result.certificate.certificate_id}`}><Button variant="success" className="mt-2">🎓 {result.lesson_result.certificate.title}</Button></Link>
          )}
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {onRestart && <Button onClick={onRestart}>{boss && !passed ? "Rematch" : "New chat"}</Button>}
            {onBack && <Button variant="secondary" onClick={onBack}>Back</Button>}
          </div>
        </Card>
      )}
    </div>
  );
}
