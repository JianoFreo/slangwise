import { useState } from "react";
import { api, errMsg } from "../../../../lib/axios";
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
      <Button variant="ghost" size="sm" onClick={() => { setOpen(true); setDone(false); setText(""); }}>🛠️ Hindi ganyan magsalita</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Hindi ganyan, eto dapat">
        {done ? (
          <div className="space-y-3 text-center">
            <p className="text-4xl">🙏</p>
            <p className="font-bold">Salamat! A native-speaker reviewer will check it. If approved, the AI learns from it.</p>
            <Button onClick={() => setOpen(false)}>Sige</Button>
          </div>
        ) : (
          <div className="space-y-3">
            {original && <p className="rounded-2xl bg-stone-100 p-3 text-sm"><span className="font-bold">We said:</span> {original}</p>}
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
