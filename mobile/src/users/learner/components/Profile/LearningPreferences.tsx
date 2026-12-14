import { useState } from "react";
import { View } from "react-native";
import type { Language, LearningGoal } from "@/interface";
import { api, errMsg } from "@/lib/axios";
import { hapticsEnabled, setHapticsEnabled } from "@/lib/feedback";
import { useSession } from "@/lib/session";
import { useApi } from "@/lib/useApi";
import { Card, Divider, Field, Select, toast, Toggle } from "@/components/ui";

const GOALS: { value: LearningGoal; label: string }[] = [
  { value: "family", label: "Talking with family" }, { value: "partner", label: "Talking with my partner" },
  { value: "travel", label: "Travel" }, { value: "work", label: "Work" },
  { value: "roots", label: "Reconnecting with my roots" }, { value: "fun", label: "Just for fun" },
];

/** What the learner studies and why: courses, chats and AI coaching all adapt to these. */
export default function LearningPreferences({ value, goal, onSaved }: { value: string | null; goal: LearningGoal | null; onSaved: () => void }) {
  const { updateStoredUser } = useSession();
  const langs = useApi<{ languages: Language[] }>("/api/public/languages");
  const [saving, setSaving] = useState(false);
  const [haptics, setHaptics] = useState(hapticsEnabled);
  const open = (langs.data?.languages ?? []).filter((l) => l.status !== "coming_soon");

  async function save(patch: { learning_language?: string; learning_goal?: LearningGoal }, message: string) {
    setSaving(true);
    try {
      const { data } = await api.patch("/api/learner/profile", patch);
      updateStoredUser(data.user);
      onSaved();
      toast.success(message);
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  }

  return (
    <Card style={{ gap: 16 }}>
      <Field label="Language you're learning" hint="Courses, chats and voting show this language first.">
        <Select label="Language you're learning" value={value ?? ""} disabled={saving || langs.loading} placeholder="Choose a language"
          options={open.map((l) => ({ value: l.language_code, label: `${l.name}${l.region ? ` (${l.region})` : ""}` }))}
          onChange={(code) => { if (code !== value) save({ learning_language: code }, `Now learning ${open.find((l) => l.language_code === code)?.name ?? code}`); }} />
      </Field>
      <Field label="Why you're learning" hint="Feedback and examples are tuned to this.">
        <Select label="Why you're learning" value={goal ?? ""} disabled={saving} placeholder="Choose a goal" options={GOALS}
          onChange={(g) => { if (g !== goal) save({ learning_goal: g }, "Learning goal updated"); }} />
      </Field>
      <Divider />
      <View>
        <Toggle value={haptics} onChange={(on) => { setHapticsEnabled(on); setHaptics(on); }}
          label="Vibration feedback" hint="A buzz for right and wrong answers and when you finish a lesson." />
      </View>
    </Card>
  );
}
