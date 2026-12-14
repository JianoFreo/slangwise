import { useState, type ReactNode } from "react";
import { View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { Check, Copy } from "lucide-react-native";
import type { Language } from "@/interface";
import { api, errMsg } from "@/lib/axios";
import { useSession } from "@/lib/session";
import Mascot from "@/components/Mascot";
import { Button, Card, Row, T, toast } from "@/components/ui";
import { color, radius } from "@/theme/tokens";
import { useLearner } from "../../Learner";

/** POST an AI tool and keep its result, loading and error. */
export function useAi<T>() {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const run = async (url: string, body: unknown) => {
    setLoading(true); setError(null);
    try { setData((await api.post<T>(url, body)).data); } catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
  };
  return { data, error, loading, run };
}

export function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button size="sm" variant="ghost" accessibilityLabel={done ? "Copied" : "Copy"}
      icon={(p) => (done ? <Check {...p} color={color.emerald600} /> : <Copy {...p} />)}
      onPress={async () => { await Clipboard.setStringAsync(text); setDone(true); toast.success("Copied to clipboard"); setTimeout(() => setDone(false), 1400); }} />
  );
}

export function Thinking({ children }: { children: ReactNode }) {
  return (
    <Card style={{ gap: 12 }}>
      <Row gap={10}><Mascot size={32} /><T variant="small" weight="medium">{children}...</T></Row>
      <View style={{ height: 26, width: "80%", borderRadius: radius.md, backgroundColor: "#ececf0" }} />
      <View style={{ height: 16, width: "60%", borderRadius: radius.md, backgroundColor: "#ececf0" }} />
    </Card>
  );
}

export function Placeholder({ children }: { children: string }) {
  return (
    <View style={{ alignItems: "center", gap: 10, borderRadius: radius.lg, borderWidth: 1, borderStyle: "dashed", borderColor: color.stone300, padding: 24 }}>
      <Mascot size={56} />
      <T variant="small" center>{children}</T>
    </View>
  );
}

/** The learner's chosen language when it's open, else Taglish. */
export function useLearningLanguage(languages: Language[]) {
  const { profile } = useLearner();
  const { user } = useSession();
  const code = profile?.user.learning_language ?? user?.learning_language;
  const open = languages.find((l) => l.language_code === code && l.status !== "coming_soon");
  return open ? open.language_code : "tl-taglish";
}

export const openLanguages = (languages: Language[]) =>
  languages.filter((l) => l.status !== "coming_soon").map((l) => ({ value: l.language_code, label: l.name }));
