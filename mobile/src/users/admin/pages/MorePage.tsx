import type { ComponentType } from "react";
import { Pressable, View } from "react-native";
import { Activity, ChevronRight, Drama, FileUp, Globe, Route, Vote, type LucideProps } from "lucide-react-native";
import AccountCard from "@/components/AccountCard";
import { PageTitle, Screen, T } from "@/components/ui";
import { color, radius, shadow } from "@/theme/tokens";
import { go, type AdminPage } from "../Admin";

/** The web sidebar pages that are not bottom tabs (the ones marked mobile: false there). */
const ITEMS: [AdminPage, ComponentType<LucideProps>, string, string][] = [
  ["paths", Route, "Paths", "Order the courses inside a full path."],
  ["imports", FileUp, "Import & export", "Bulk add entries; export approved data."],
  ["vote-results", Vote, "Tama ba? results", "Weighted votes and promoting winners."],
  ["personas", Drama, "AI personas", "Chat partners and boss characters."],
  ["languages", Globe, "Languages", "Live, beta or coming soon."],
  ["activity", Activity, "Activity", "Who did what, newest first."],
];

export default function MorePage() {
  return (
    <Screen>
      <PageTitle title="More" />
      <View style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: color.stone200, backgroundColor: color.white, overflow: "hidden", ...shadow.soft }}>
        {ITEMS.map(([page, Icon, title, hint], i) => (
          <Pressable key={page} accessibilityRole="button" onPress={() => go(page)}
            style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 12, padding: 14, minHeight: 64 }, i > 0 && { borderTopWidth: 1, borderTopColor: color.stone100 }, pressed && { backgroundColor: color.stone50 }]}>
            <View style={{ width: 36, height: 36, borderRadius: radius.md, backgroundColor: color.brand50, alignItems: "center", justifyContent: "center" }}><Icon size={18} color={color.brand700} /></View>
            <View style={{ flex: 1 }}><T weight="semibold">{title}</T><T variant="xs">{hint}</T></View>
            <ChevronRight size={18} color={color.stone300} />
          </Pressable>
        ))}
      </View>
      <AccountCard />
    </Screen>
  );
}
