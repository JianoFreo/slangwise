import { useState } from "react";
import { api, errMsg } from "../../../lib/axios";
import { useApi } from "../../../lib/useApi";
import type { ChatSession, Persona } from "../../../interface";
import { Button, Card, ErrorNote, Loading, PageTitle, Pill, ScoreChip, StatusPill } from "../../../components/ui";
import ChatWindow from "../../../components/chat/ChatWindow";
import { useLearner } from "../Learner";

type PersonaRow = Persona & { language_name: string };
type SessionRow = Pick<ChatSession, "session_id" | "status" | "final_score" | "lesson_id" | "persona"> & { user_turns: number; updated_at: string };

export default function ChatPage({ sessionId }: { sessionId: string | null }) {
  const { go, refreshProfile } = useLearner();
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
  return (
    <div className="space-y-6">
      <PageTitle title="Chat practice" subtitle="Talk to real-sounding Filipinos. Every reply gets a Tunog Tao score." />
      <ErrorNote message={personas.error ?? sessions.error ?? error} />
      <div className="grid gap-3 sm:grid-cols-2">
        {(personas.data?.personas ?? []).map((p) => (
          <Card key={p.persona_id} className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <span className="text-5xl" aria-hidden>{p.avatar_emoji}</span>
              <div><p className="font-display text-xl font-extrabold">{p.name}</p><div className="flex flex-wrap gap-1"><Pill tone="sky">{p.language_name}</Pill><Pill>{p.register}</Pill></div></div>
            </div>
            <p className="text-sm text-stone-600">{p.scenario}</p>
            <Button className="mt-auto" loading={busy === p.persona_id} onClick={() => start({ persona_id: p.persona_id })}>Chat with {p.name.split(" ")[0]}</Button>
          </Card>
        ))}
      </div>
      {(sessions.data?.sessions.length ?? 0) > 0 && (
        <section>
          <h2 className="mb-2 font-display text-xl font-extrabold">Recent chats</h2>
          <ul className="space-y-2">
            {sessions.data!.sessions.map((s) => (
              <li key={s.session_id}>
                <button onClick={() => go("chat", { id: s.session_id })} className="flex w-full items-center gap-3 rounded-2xl border-2 border-stone-200 bg-white p-3 text-left hover:border-stone-400">
                  <span className="text-2xl">{s.persona.avatar_emoji}</span>
                  <span className="flex-1 font-bold">{s.persona.name}{s.lesson_id ? " · boss" : ""} <span className="text-xs font-semibold text-stone-500">· {s.user_turns} replies</span></span>
                  {s.final_score !== null && <ScoreChip score={s.final_score} />}
                  <StatusPill status={s.status} />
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
