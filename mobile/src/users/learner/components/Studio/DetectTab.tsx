import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { Bot, ScanSearch, UserRound } from "lucide-react-native";
import type { DetectResult, Language } from "@/interface";
import { Button, Card, CountUp, ErrorNote, Field, Row, Select, T, Textarea } from "@/components/ui";
import { color, radius } from "@/theme/tokens";
import { openLanguages, Thinking, useAi, useLearningLanguage } from "./shared";

function highlight(text: string, spans: DetectResult["stiff_spans"]) {
  const parts: ReactNode[] = [];
  let rest = text;
  let key = 0;
  for (const sp of spans) {
    const i = rest.toLowerCase().indexOf(sp.text.toLowerCase());
    if (i < 0 || !sp.text) continue;
    parts.push(rest.slice(0, i));
    parts.push(<T key={key++} tone={color.rose900} style={{ backgroundColor: color.rose100, textDecorationLine: "underline", textDecorationColor: color.rose400 }}>{rest.slice(i, i + sp.text.length)}</T>);
    rest = rest.slice(i + sp.text.length);
  }
  parts.push(rest);
  return parts;
}

/** Human check: does this sound human or machine-written? */
export default function DetectTab({ languages }: { languages: Language[] }) {
  const [text, setText] = useState("");
  const [lang, setLang] = useState(useLearningLanguage(languages));
  const d = useAi<DetectResult>();
  const [checked, setChecked] = useState("");
  const score = d.data?.score ?? 0;
  const tone = score >= 75 ? color.emerald600 : score >= 45 ? color.amber600 : color.rose600;
  return (
    <View style={{ gap: 16 }}>
      <Card style={{ gap: 12 }}>
        <T variant="small">Paste a caption, a message or an AI translation. We’ll tell you whether it sounds human or machine-written.</T>
        <Textarea accessibilityLabel="Text to check" value={text} onChangeText={setText} placeholder="Ako ay nagagalak na makilala ka." maxLength={1500} style={{ minHeight: 130 }} />
        <Field label="Language"><Select label="Language" value={lang} onChange={setLang} options={openLanguages(languages)} /></Field>
        <Button size="lg" loading={d.loading} disabled={!text.trim()} icon={(p) => <ScanSearch {...p} />} onPress={() => { setChecked(text); d.run("/api/learner/ai/detect", { text, language_code: lang }); }}>Check it</Button>
      </Card>
      <ErrorNote message={d.error} />
      {d.loading && <Thinking>Analysing</Thinking>}
      {!d.loading && d.data && (
        <>
          <Card style={{ alignItems: "center", gap: 8 }}>
            <T variant="small" weight="medium">Human score</T>
            <CountUp value={score} variant="display" tone={tone} />
            <View style={{ alignSelf: "stretch", marginHorizontal: 16, height: 10, borderRadius: 5, flexDirection: "row", overflow: "visible" }}>
              <View style={{ flex: 1, backgroundColor: color.rose400, borderTopLeftRadius: 5, borderBottomLeftRadius: 5 }} />
              <View style={{ flex: 1, backgroundColor: color.amber200 }} />
              <View style={{ flex: 1, backgroundColor: color.emerald300, borderTopRightRadius: 5, borderBottomRightRadius: 5 }} />
              <View style={{ position: "absolute", top: -5, left: `${score}%`, marginLeft: -10, width: 20, height: 20, borderRadius: 10, borderWidth: 3, borderColor: color.white, backgroundColor: color.ink }} />
            </View>
            <Row style={{ alignSelf: "stretch", justifyContent: "space-between", marginHorizontal: 16 }}>
              <Row gap={4}><Bot size={14} color={color.stone500} /><T variant="xs" weight="medium">Machine</T></Row>
              <Row gap={4}><T variant="xs" weight="medium">Human</T><UserRound size={14} color={color.stone500} /></Row>
            </Row>
            <T variant="title" center style={{ marginTop: 8 }}>{d.data.verdict}</T>
          </Card>
          {d.data.stiff_spans.length > 0 && (
            <Card style={{ gap: 12 }}>
              <T style={{ lineHeight: 26 }}>{highlight(checked, d.data.stiff_spans)}</T>
              {d.data.stiff_spans.map((sp, i) => (
                <View key={i} style={{ borderRadius: radius.md, backgroundColor: color.stone50, borderWidth: 1, borderColor: color.stone200, padding: 12, gap: 4 }}>
                  <Row wrap gap={6}>
                    <T variant="small" weight="medium" tone={color.rose700} style={{ textDecorationLine: "line-through" }}>{sp.text}</T>
                    <T variant="small" tone={color.stone400}>to</T>
                    <T variant="small" weight="semibold" tone={color.emerald700}>{sp.casual_rewrite}</T>
                  </Row>
                  <T variant="small">{sp.why}</T>
                </View>
              ))}
            </Card>
          )}
        </>
      )}
    </View>
  );
}
