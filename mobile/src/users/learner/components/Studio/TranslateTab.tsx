import { useState } from "react";
import { View } from "react-native";
import * as WebBrowser from "expo-web-browser";
import { Sparkles } from "lucide-react-native";
import type { Language, Register, SpellingStyle, TranslateResult } from "@/interface";
import { REGISTERS, SPELLING_STYLES } from "@/interface";
import SpeakButton from "@/components/SpeakButton";
import { Button, Card, Checkbox, Dial, Divider, ErrorNote, Field, Row, Select, T, Textarea } from "@/components/ui";
import { color, radius } from "@/theme/tokens";
import SuggestButton from "../Lesson/SuggestButton";
import { CopyButton, openLanguages, Placeholder, Thinking, useAi, useLearningLanguage } from "./shared";

const TALKING_TO = [
  { value: "barkada", label: "Friends" }, { value: "crush", label: "Crush" }, { value: "lola", label: "Grandparent" },
  { value: "boss", label: "Boss" }, { value: "customer", label: "Customer" },
];
const SOURCES = [{ value: "auto", label: "Auto-detect" }, { value: "en", label: "English" }, { value: "tl", label: "Tagalog" }, { value: "ceb", label: "Bisaya" }];

export default function TranslateTab({ languages }: { languages: Language[] }) {
  const [text, setText] = useState("");
  const [source, setSource] = useState("auto");
  const [target, setTarget] = useState(useLearningLanguage(languages));
  const [register, setRegister] = useState<Register>("taglish");
  const [spelling, setSpelling] = useState<SpellingStyle>("casual_chat");
  const [talkingTo, setTalkingTo] = useState("barkada");
  const [dated, setDated] = useState(false);
  const t = useAi<TranslateResult>();
  const go = () => text.trim() && t.run("/api/learner/ai/translate", { text, source_lang: source, target_language: target, register, spelling_style: spelling, talking_to: talkingTo, include_dated: dated });

  return (
    <View style={{ gap: 16 }}>
      <Card style={{ gap: 16 }}>
        <Textarea accessibilityLabel="Text to translate" value={text} onChangeText={setText} maxLength={1000} placeholder="I'm not going anymore, I'm really tired" style={{ fontSize: 18, minHeight: 120 }} />
        <Row gap={10} style={{ alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}><Field label="From"><Select label="From" value={source} onChange={setSource} options={SOURCES} /></Field></View>
          <View style={{ flex: 1 }}><Field label="To"><Select label="To" value={target} onChange={setTarget} options={openLanguages(languages)} /></Field></View>
        </Row>
        <Dial label="Register" value={register} onChange={setRegister} items={REGISTERS} />
        <Dial label="Spelling style" value={spelling} onChange={setSpelling} items={SPELLING_STYLES} />
        <Dial label="Talking to" value={talkingTo} onChange={setTalkingTo} items={TALKING_TO} />
        <Checkbox value={dated} onChange={setDated} label="Allow older slang (lodi, petmalu...)" />
        <Button size="lg" loading={t.loading} disabled={!text.trim()} icon={(p) => <Sparkles {...p} />} onPress={go}>Translate</Button>
      </Card>

      <ErrorNote message={t.error} />
      {t.loading && <Thinking>Translating</Thinking>}
      {!t.loading && t.data && (
        <>
          <Card style={{ backgroundColor: color.brand50, borderColor: color.brand200 }}>
            <Row style={{ alignItems: "flex-start" }}>
              <T variant="h2" style={{ flex: 1 }} selectable>{t.data.translation}</T>
              <SpeakButton text={t.data.translation} languageCode={target} />
              <CopyButton text={t.data.translation} />
            </Row>
          </Card>
          {t.data.alternatives.length > 0 && (
            <Card style={{ gap: 4 }}>
              <T variant="small" weight="medium">Other ways to say it</T>
              {t.data.alternatives.map((a, i) => (
                <View key={a}>
                  {i > 0 && <Divider />}
                  <Row style={{ justifyContent: "space-between", minHeight: 44 }}><T weight="medium" style={{ flex: 1 }} selectable>{a}</T><CopyButton text={a} /></Row>
                </View>
              ))}
            </Card>
          )}
          {(t.data.notes.length > 0 || (t.data.sources?.length ?? 0) > 0) && (
            <Card style={{ gap: 8 }}>
              <T variant="small" weight="medium">Why this phrasing</T>
              {t.data.notes.map((n) => <T key={n} variant="small" tone={color.stone700}>•  {n}</T>)}
              {(t.data.sources?.length ?? 0) > 0 && (
                <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: color.stone100, paddingTop: 10 }}>
                  <T variant="xs" weight="medium">Real usage looked up for this translation</T>
                  <Row wrap gap={6}>
                    {t.data.sources!.map((src) => (
                      <T key={src.url} variant="xs" tone={color.stone600} accessibilityRole="link" onPress={() => WebBrowser.openBrowserAsync(src.url)}
                        style={{ backgroundColor: color.stone100, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 4, overflow: "hidden" }}>{src.label}</T>
                    ))}
                  </Row>
                  <T variant="xs" tone={color.stone400}>From Wiktionary (CC BY-SA 4.0) and Tatoeba (CC BY 2.0 FR).</T>
                </View>
              )}
            </Card>
          )}
          <SuggestButton languageCode={target} context={`Translator Studio (${register}, ${spelling}, to ${talkingTo}): "${text}"`} original={t.data.translation} />
        </>
      )}
      {!t.loading && !t.data && !t.error && <Placeholder>Type something, pick a tone, and see how people would actually say it.</Placeholder>}
    </View>
  );
}
