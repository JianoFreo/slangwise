import { Pressable, StyleSheet, View } from "react-native";
import { Flame, Sparkles } from "lucide-react-native";
import { Logo } from "@/components/Mascot";
import { CountUp } from "@/components/ui";
import { useSession } from "@/lib/session";
import { color, radius } from "@/theme/tokens";
import { useLearner } from "../Learner";

/** The web shell's header badge: logo, streak and XP, tapping either opens Profile. */
export default function TopBar() {
  const { go, profile } = useLearner();
  const { user: stored } = useSession();
  const user = profile?.user ?? stored;
  return (
    <View style={s.bar}>
      <Logo small />
      <View style={{ flexDirection: "row", gap: 6 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${user?.streak_days ?? 0}-day streak`} onPress={() => go("profile")} style={s.chip}>
          <Flame size={16} color={color.orange500} />
          <CountUp value={user?.streak_days ?? 0} variant="title" tone={color.orange700} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`${user?.xp ?? 0} XP`} onPress={() => go("profile")} style={s.chip}>
          <Sparkles size={16} color={color.brand600} />
          <CountUp value={user?.xp ?? 0} variant="title" tone={color.brand700} />
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  chip: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 36, paddingHorizontal: 10, borderRadius: radius.full, backgroundColor: color.white, borderWidth: 1, borderColor: color.stone200 },
});
