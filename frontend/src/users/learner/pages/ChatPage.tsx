import { useState } from "react";
import { api, errMsg } from "../../../lib/axios";
import { useApi } from "../../../lib/useApi";
import type { ChatSession, Persona } from "../../../interface";
import { Button, Card, ErrorNote, Loading, PageTitle, Pill, ScoreChip, StatusPill } from "../../../components/ui";
import { Avatar } from "../../../components/CourseCover";
import { ChevronRight, MessageCircle } from "lucide-react";
import ChatWindow from "../../../components/chat/ChatWindow";
import { useLearner } from "../Learner";

type PersonaRow = Persona & { language_name: string };
type SessionRow = Pick<ChatSession, "session_id" | "status" | "final_score" | "lesson_id" | "persona"> & { user_turns: number; updated_at: string };

export default function ChatPage({ sessionId }: { sessionId: string | null }) {
  const { go, refreshProfile, profile } = useLearner();
  const personas = useApi<{ personas: PersonaRow[] }>(sessionId ? null : "/api/learner/personas");
  const sessions = useApi<{ sessions: SessionRow[] }>(sessionId ? null : "/api/learner/chat/sessions");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function start(body: { persona_id?: string; lesson_id?: string }) {
    setBusy(body.persona_id ?? body.lesson_id ?? "x"); setError(null);
    try {
      const { data } = await api.post<{ session_id: string }>("/api/learner/chat/sessions", body);
      go("chat", { id: data.session_id });
    } catch (e) { setError(errMsg(e)); } finally { setBusy(null); }
  }

  if (sessionId) {
    return <ChatSessionView sessionId={sessionId} onStart={start} onDone={refreshProfile} error={error} />;
  }
  if (personas.loading || sessions.loading) return <Loading />;
  // characters who speak the language being learned come first
  const all = personas.data?.personas ?? [];
  const mine = profile?.user.learning_language;
  const own = all.filter((p) => p.language_code === mine);
  const personaGroups = [
    { title: own.length ? `In ${own[0].language_name}` : "Characters", list: own.length ? own : all },
    { title: "Other languages", list: own.length ? all.filter((p) => p.language_code !== mine) : [] },
  ];
  return (
    <div className="space-y-6">
      <PageTitle title="Chat practice" subtitle="Practice real conversations. Every reply gets a score and tips." />
      <ErrorNote message={personas.error ?? sessions.error ?? error} />
      {personaGroups.map((g) => g.list.length > 0 && (
        <section key={g.title} className="space-y-3">
          {personaGroups[1].list.length > 0 && <h2 className="font-display text-xl font-bold">{g.title}</h2>}
          <div className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {g.list.map((p) => (
          <Card key={p.persona_id} className="group flex flex-col gap-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-lift">
            <div className="flex items-center gap-3">
              <Avatar name={p.name} size={48} className="transition-transform group-hover:scale-105" />
              <div className="min-w-0"><p className="font-display text-lg font-bold">{p.name}</p><div className="mt-1 flex flex-wrap gap-1"><Pill tone="brand">{p.language_name}</Pill><Pill>{p.register}</Pill></div></div>
            </div>
            <p className="text-sm text-stone-500">{p.scenario}</p>
            {p.opening_line && <p className="rounded-2xl rounded-bl-md bg-stone-100 px-3.5 py-2 text-sm text-stone-700">{p.opening_line}</p>}
            <Button className="mt-auto" variant="secondary" loading={busy === p.persona_id} onClick={() => start({ persona_id: p.persona_id })}><MessageCircle aria-hidden />Chat with {p.name.split(" ")[0]}</Button>
          </Card>
            ))}
          </div>
        </section>
      ))}
      {(sessions.data?.sessions.length ?? 0) > 0 && (
        <section>
          <h2 className="mb-3 font-display text-xl font-bold">Recent chats</h2>
          <ul className="divide-y divide-stone-100 overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-soft">
            {sessions.data!.sessions.map((s) => (
              <li key={s.session_id}>
                <button onClick={() => go("chat", { id: s.session_id })} className="group flex w-full items-center gap-3 p-3.5 text-left transition hover:bg-stone-50">
                  <Avatar name={s.persona.name} size={36} />
                  <span className="min-w-0 flex-1"><span className="block font-medium">{s.persona.name}{s.lesson_id ? " (final chat)" : ""}</span><span className="text-xs text-stone-500">{s.user_turns} replies</span></span>
                  {s.final_score !== null && <ScoreChip score={s.final_score} />}
                  <StatusPill status={s.status} />
                  <ChevronRight className="size-4 text-stone-300 transition group-hover:translate-x-0.5" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function ChatSessionView({ sessionId, onStart, onDone, error }: { sessionId: string; onStart: (b: { persona_id?: string; lesson_id?: string }) => void; onDone: () => void; error: string | null }) {
  const { go } = useLearner();
  const s = useApi<{ session: ChatSession }>(`/api/learner/chat/${sessionId}`, [sessionId]);
  const sess = s.data?.session;
  return (
    <>
      <ErrorNote message={error} />
      <ChatWindow
        key={sessionId} sessionId={sessionId}
        onBack={() => { onDone(); sess?.boss ? go("course", { id: sess.boss.course_id }) : go("chat"); }}
        onRestart={sess ? () => onStart(sess.lesson_id ? { lesson_id: sess.lesson_id } : { persona_id: sess.persona_id }) : undefined}
      />
    </>
  );
}
