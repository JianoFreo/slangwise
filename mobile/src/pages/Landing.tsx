import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { ArrowRight, MessagesSquare, SlidersHorizontal, Sparkles } from "lucide-react-native";
import Mascot, { Logo } from "@/components/Mascot";
import { Button, T } from "@/components/ui";
import { color, radius } from "@/theme/tokens";

const FEATURES = [
  { Icon: Sparkles, title: "Real Filipino, not textbook", body: "Taglish, text-speak and everyday slang, explained in English." },
  { Icon: MessagesSquare, title: "Chat with AI characters", body: "Tita Baby, Kuya Driver, the barkada. Every reply gets a tunog tao score." },
  { Icon: SlidersHorizontal, title: "Translator Studio", body: "Any sentence in Textbook, Casual, Texting or Gen Z style." },
];

/** Signed-out landing: the pitch, a sample chat, and the way in. */
export default function Landing() {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: color.ink }}>
      <ScrollView contentContainerStyle={[s.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}>
        <Logo small light />
        <View style={{ gap: 10, marginTop: 24 }}>
          <T variant="display" tone={color.white}>Learn the Filipino people actually speak.</T>
          <T tone="rgba(255,255,255,0.65)">For partners, friends, expats, travelers and heritage learners. Sound natural, not stiff.</T>
        </View>

        <View style={s.chat}>
          <View style={s.chatHead}>
            <Mascot size={36} mood="happy" />
            <View style={{ flex: 1 }}>
              <T variant="small" weight="semibold" tone={color.white}>Tita Baby</T>
              <T variant="xs" tone="rgba(255,255,255,0.5)">Family reunion</T>
            </View>
            <View style={s.online} />
          </View>
          <View style={s.them}><T tone={color.white}>Uy! Kumusta ka na? Kumain ka na ba?</T></View>
          <View style={{ alignSelf: "flex-end", alignItems: "flex-end", gap: 6, maxWidth: "80%" }}>
            <View style={s.me}><T tone={color.white}>Okay lang po, Tita! Kain tayo?</T></View>
            <View style={s.score}><T variant="xs" weight="medium" tone={color.emerald300}>Sounds natural · 92</T></View>
          </View>
          <View style={s.them}><T tone={color.white}>Ay, ang galang! Tara, upo ka dito.</T></View>
        </View>

        <View style={{ gap: 14, marginTop: 8 }}>
          {FEATURES.map(({ Icon, title, body }) => (
            <View key={title} style={s.feature}>
              <View style={s.featureIcon}><Icon size={20} color={color.brand300} /></View>
              <View style={{ flex: 1 }}>
                <T weight="semibold" tone={color.white}>{title}</T>
                <T variant="small" tone="rgba(255,255,255,0.6)">{body}</T>
              </View>
            </View>
          ))}
        </View>

        <View style={{ gap: 10, marginTop: 16 }}>
          <Button size="lg" iconRight={(p) => <ArrowRight {...p} />} onPress={() => router.push("/signup")}>Start learning free</Button>
          <Button size="lg" variant="secondary" onPress={() => router.push("/login")}>I already have an account</Button>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  content: { paddingHorizontal: 20, gap: 20 },
  chat: { gap: 10, borderRadius: radius.lg, backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", padding: 16 },
  chatHead: { flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.1)" },
  online: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.emerald300 },
  them: { alignSelf: "flex-start", maxWidth: "80%", backgroundColor: "rgba(255,255,255,0.1)", borderRadius: radius.lg, borderBottomLeftRadius: 4, paddingHorizontal: 14, paddingVertical: 8 },
  me: { backgroundColor: color.brand600, borderRadius: radius.lg, borderBottomRightRadius: 4, paddingHorizontal: 14, paddingVertical: 8 },
  score: { borderRadius: radius.full, borderWidth: 1, borderColor: "rgba(110,231,183,0.3)", backgroundColor: "rgba(110,231,183,0.12)", paddingHorizontal: 8, paddingVertical: 2 },
  feature: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  featureIcon: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: "rgba(155,140,250,0.15)", alignItems: "center", justifyContent: "center" },
});
