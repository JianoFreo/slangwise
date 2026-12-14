import { useState } from "react";
import { View } from "react-native";
import { HeartHandshake, MessageSquarePlus } from "lucide-react-native";
import { api, errMsg } from "@/lib/axios";
import { color, radius } from "@/theme/tokens";
import { Button, ErrorNote, Field, Input, Sheet, T, Textarea } from "@/components/ui";

/** "Hindi ganyan magsalita, eto dapat": the learner side of the data flywheel. Port of SuggestButton.tsx. */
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
      <Button variant="ghost" size="sm" icon={(p) => <MessageSquarePlus {...p} />} onPress={() => { setOpen(true); setDone(false); setText(""); }}>Suggest a better phrasing</Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Suggest a better phrasing">
        {done ? (
          <View style={{ alignItems: "center", gap: 10, paddingVertical: 8 }}>
            <View style={{ width: 56, height: 56, borderRadius: radius.lg, backgroundColor: color.emerald100, alignItems: "center", justifyContent: "center" }}>
              <HeartHandshake size={28} color={color.emerald600} />
            </View>
            <T variant="title">Thanks for the suggestion</T>
            <T variant="small" center>A native-speaker reviewer will check it. If approved, the AI learns from it.</T>
            <Button onPress={() => setOpen(false)}>Done</Button>
          </View>
        ) : (
          <>
            {!!original && (
              <View style={{ borderRadius: radius.md, backgroundColor: color.stone50, borderWidth: 1, borderColor: color.stone200, padding: 12 }}>
                <T variant="small" tone={color.stone700}><T variant="small" weight="semibold" tone={color.stone700}>We said: </T>{original}</T>
              </View>
            )}
            <Field label="How do people actually say it?"><Input value={text} onChangeText={setText} maxLength={300} autoFocus /></Field>
            <Field label="Meaning in English (optional)"><Input value={meaning} onChangeText={setMeaning} maxLength={300} /></Field>
            <Field label="Who says it, where? (optional)"><Textarea value={note} onChangeText={setNote} maxLength={300} /></Field>
            <ErrorNote message={error} />
            <Button size="lg" disabled={!text.trim()} loading={busy} onPress={send}>Send suggestion</Button>
          </>
        )}
      </Sheet>
    </>
  );
}
