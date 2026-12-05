import { useState } from "react";
import { api, errMsg } from "../../../../lib/axios";
import { HeartHandshake, MessageSquarePlus } from "lucide-react";
import { Button, ErrorNote, Field, Input, Modal, Textarea } from "../../../../components/ui";

/** "Hindi ganyan magsalita, eto dapat": the learner side of the data flywheel. */
export default function SuggestButton({ languageCode, context, original }: { languageCode: string; context: string; original: string }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [meaning, setMeaning] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function send() {
    setBusy(true); setError(null);
    try {
      await api.post("/api/learner/suggestions", { language_code: languageCode, text, meaning_en: meaning || undefined, original: original || undefined, context: [context, note].filter(Boolean).join(" | ") });
      setDone(true);
    } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  }
  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => { setOpen(true); setDone(false); setText(""); }}><MessageSquarePlus aria-hidden />Suggest a better phrasing</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Suggest a better phrasing">
        {done ? (
          <div className="space-y-3 text-center">
            <span className="mx-auto grid size-14 animate-bounce-in place-items-center rounded-2xl bg-emerald-100 text-emerald-600"><HeartHandshake className="size-7" aria-hidden /></span>
            <p className="font-display text-lg font-bold">Thanks for the suggestion</p>
            <p className="text-sm text-stone-500">A native-speaker reviewer will check it. If approved, the AI learns from it.</p>
            <Button onClick={() => setOpen(false)}>Done</Button>
          </div>
        ) : (
          <div className="space-y-3">
            {original && <p className="rounded-xl bg-stone-50 p-3 text-sm ring-1 ring-stone-200"><span className="font-semibold">We said:</span> {original}</p>}
            <Field label="How do people actually say it?"><Input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} autoFocus /></Field>
            <Field label="Meaning in English (optional)"><Input value={meaning} onChange={(e) => setMeaning(e.target.value)} maxLength={300} /></Field>
            <Field label="Who says it, where? (optional)"><Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} /></Field>
            <ErrorNote message={error} />
            <Button className="w-full" disabled={!text.trim()} loading={busy} onClick={send}>Send suggestion</Button>
          </div>
        )}
      </Modal>
    </>
  );
}
