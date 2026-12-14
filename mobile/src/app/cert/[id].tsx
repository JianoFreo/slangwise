import { Share, StyleSheet, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, GraduationCap, Share2 } from "lucide-react-native";
import type { Certificate } from "@/interface";
import { WEB_BASE } from "@/lib/config";
import { useApi } from "@/lib/useApi";
import Mascot from "@/components/Mascot";
import { Button, Loading, Row, Screen, T } from "@/components/ui";
import { color, radius, shadow } from "@/theme/tokens";

/** Public certificate (works signed out too). Port of frontend/src/pages/CertificatePage.tsx. */
export default function CertificateScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, loading } = useApi<{ certificate: Certificate }>(`/api/public/cert/${id}`, [id]);
  const c = data?.certificate;
  const url = `${WEB_BASE}/cert/${id}`;

  async function share() {
    if (!c) return;
    await Share.share({ title: c.title, message: `${c.display_name} is ${c.title} on Slangwise! ${url}`, url });
  }
  const back = () => (router.canGoBack() ? router.back() : router.replace("/"));

  return (
    <Screen>
      <Button variant="ghost" size="sm" icon={(p) => <ArrowLeft {...p} />} onPress={back} style={{ alignSelf: "flex-start" }}>Back</Button>
      {loading && <Loading />}
      {!loading && (error || !c) && (
        <View style={[s.card, { alignItems: "center", gap: 8 }]}>
          <Mascot size={80} mood="sad" />
          <T variant="h2">Certificate not found</T>
          <T variant="small">Check the link and try again.</T>
        </View>
      )}
      {c && (
        <>
          <View accessibilityLabel="Certificate" style={s.card}>
            <View style={s.inner}>
              <T variant="xs" weight="semibold" tone={color.stone400} center style={{ letterSpacing: 3, textTransform: "uppercase" }}>Certificate of completion</T>
              <View style={s.badge}><GraduationCap size={32} color={color.white} /></View>
              <T tone={color.stone500} center>This certifies that</T>
              <T variant="display" center>{c.display_name}</T>
              <T tone={color.stone500} center style={{ marginTop: 8 }}>has earned the title</T>
              <T variant="h2" tone={color.brand700} center>{c.title}</T>
              <T tone={color.stone600} center style={{ marginTop: 8 }}>for completing <T weight="semibold" tone={color.stone600}>{c.course_title}</T> ({c.language_name})</T>
              <View style={s.stats}>
                <View style={s.stat}><T variant="h1" tone={color.emerald600}>{c.final_score}</T><T variant="xs">Final score</T></View>
                <View style={[s.stat, { borderLeftWidth: 1, borderLeftColor: color.stone200 }]}>
                  <T variant="title">{new Date(c.issued_at).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}</T>
                  <T variant="xs">Issued</T>
                </View>
              </View>
              <T variant="xs" tone={color.stone400} center style={{ fontFamily: "monospace", marginTop: 16 }}>{c.certificate_id}</T>
            </View>
          </View>
          <Row style={{ justifyContent: "center" }}>
            <Button icon={(p) => <Share2 {...p} />} onPress={share}>Share</Button>
          </Row>
        </>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: radius.xxl, backgroundColor: color.white, padding: 12, borderWidth: 1, borderColor: color.stone200, ...shadow.pop },
  inner: { borderRadius: radius.xl, borderWidth: 1, borderColor: color.stone200, paddingHorizontal: 16, paddingVertical: 28, gap: 6, alignItems: "center" },
  badge: { width: 64, height: 64, borderRadius: radius.lg, backgroundColor: color.brand600, alignItems: "center", justifyContent: "center", marginVertical: 16, ...shadow.lift },
  stats: { flexDirection: "row", alignSelf: "stretch", marginTop: 24, paddingTop: 20, borderTopWidth: 1, borderTopColor: color.stone200 },
  stat: { flex: 1, alignItems: "center", gap: 2 },
});
