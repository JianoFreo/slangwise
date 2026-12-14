import { RefreshControl, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { Award, BookCheck, ChevronRight, Flame, GraduationCap, Lock, MessageCircle, Sparkles } from "lucide-react-native";
import AccountCard from "@/components/AccountCard";
import { Avatar } from "@/components/CourseCover";
import { Card, CountUp, Empty, Loading, ProgressBar, Row, Screen, T } from "@/components/ui";
import { color, radius } from "@/theme/tokens";
import LearningPreferences from "../components/Profile/LearningPreferences";
import { useLearner } from "../Learner";

const LEVELS = ["Turista", "Balikbayan", "Kapitbahay", "Barkada", "Pinoy na Pinoy"];

/** Port of frontend/src/users/learner/pages/ProfilePage.tsx, plus account actions (the web sidebar footer). */
export default function ProfilePage() {
  const { profile, refreshProfile } = useLearner();
  if (!profile) return <Screen><Loading /></Screen>;
  const { user, level, streak, badges, certificates, stats } = profile;
  const name = user.display_name ?? user.username;
  const li = LEVELS.indexOf(level.name);
  const earned = badges.filter((b) => b.earned).length;
  const STATS = [
    { Icon: Sparkles, tint: color.amber500, value: user.xp, label: "Total XP" },
    { Icon: Flame, tint: color.orange500, value: streak.current, label: streak.longest > streak.current ? `Day streak · best ${streak.longest}` : "Day streak" },
    { Icon: BookCheck, tint: color.emerald600, value: stats.lessons_completed, label: "Lessons done" },
    { Icon: MessageCircle, tint: color.brand600, value: stats.avg_tunog_tao || 0, label: "Avg. human score" },
  ];

  return (
    <Screen refreshControl={<RefreshControl refreshing={false} onRefresh={refreshProfile} tintColor={color.brand600} />}>
      <Row gap={14}>
        <Avatar name={name} size={64} />
        <View style={{ flex: 1 }}>
          <T variant="h1" numberOfLines={1}>{name}</T>
          <T tone={color.stone500}>@{user.username}</T>
        </View>
      </Row>

      <LearningPreferences value={user.learning_language ?? null} goal={user.learning_goal ?? null} onSaved={refreshProfile} />

      <Card style={{ gap: 14 }}>
        <Row style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <View><T variant="small" weight="medium">Current level</T><T variant="h1">{level.name}</T></View>
          <T variant="small" style={{ flexShrink: 1, textAlign: "right" }}>{level.next_level ? `${level.xp_to_next} XP to ${level.next_level}` : "Max level"}</T>
        </Row>
        <ProgressBar value={level.progress} tone="brand" style={{ flex: 0 }} />
        <View accessibilityLabel="Levels" style={{ flexDirection: "row", gap: 4 }}>
          {LEVELS.map((l, i) => (
            <View key={l} style={{ flex: 1, alignItems: "center", gap: 6 }}>
              <View style={{ alignSelf: "stretch", height: 6, borderRadius: 3, backgroundColor: i <= li ? color.brand500 : color.stone200 }} />
              <T variant="xs" weight={i === li ? "semibold" : "regular"} tone={i === li ? color.ink : color.stone400} center style={{ fontSize: 10, lineHeight: 13 }}>{l}</T>
            </View>
          ))}
        </View>
      </Card>

      <View style={s.grid}>
        {STATS.map(({ Icon, tint, value, label }) => (
          <Card key={label} style={s.gridItem}>
            <Icon size={20} color={tint} />
            <CountUp value={value} variant="h2" />
            <T variant="xs">{label}</T>
          </Card>
        ))}
      </View>

      <View style={{ gap: 12 }}>
        <T variant="h3">Certificates</T>
        {certificates.length === 0 ? <Empty title="No certificates yet" icon={<GraduationCap size={22} color={color.stone400} />}>Finish a course to earn one.</Empty> : (
          certificates.map((c) => (
            <Card key={c.certificate_id} onPress={() => router.push({ pathname: "/cert/[id]", params: { id: c.certificate_id } })} style={{ flexDirection: "row", alignItems: "center", gap: 14, padding: 14 }}>
              <View style={s.certIcon}><GraduationCap size={24} color={color.emerald700} /></View>
              <View style={{ flex: 1 }}>
                <T weight="semibold" numberOfLines={1}>{c.title}</T>
                <T variant="small" numberOfLines={1}>{c.course_title} · score {c.final_score}</T>
              </View>
              <ChevronRight size={20} color={color.stone300} />
            </Card>
          ))
        )}
      </View>

      <View style={{ gap: 12 }}>
        <Row style={{ justifyContent: "space-between", alignItems: "baseline" }}>
          <T variant="h3">Badges</T>
          <T variant="small">{earned} of {badges.length}</T>
        </Row>
        <View style={s.grid}>
          {badges.map((b) => (
            <View key={b.badge_code} accessibilityLabel={`${b.name}${b.earned ? "" : " (locked)"}: ${b.description}`}
              style={[s.gridItem, s.badge, b.earned ? s.badgeOn : s.badgeOff]}>
              <View style={[s.badgeIcon, { backgroundColor: b.earned ? color.amber400 : color.stone200 }]}>
                {b.earned ? <Award size={20} color={color.white} /> : <Lock size={16} color={color.stone400} />}
              </View>
              <T variant="small" weight="semibold" tone={b.earned ? color.ink : color.stone500}>{b.name}</T>
              <T variant="xs">{b.description}</T>
            </View>
          ))}
        </View>
      </View>

      <AccountCard />
    </Screen>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  gridItem: { flexBasis: "47%", flexGrow: 1, gap: 6, padding: 14 },
  certIcon: { width: 48, height: 48, borderRadius: radius.md, backgroundColor: color.emerald100, alignItems: "center", justifyContent: "center" },
  badge: { borderRadius: radius.lg, borderWidth: 1 },
  badgeOn: { borderColor: color.amber200, backgroundColor: color.white },
  badgeOff: { borderStyle: "dashed", borderColor: color.stone200, backgroundColor: "rgba(250,250,249,0.6)" },
  badgeIcon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", marginBottom: 4 },
});
