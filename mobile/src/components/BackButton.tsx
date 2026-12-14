import { Pressable } from "react-native";
import { router } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { color } from "@/theme/tokens";
import { T } from "./ui";

/** "← Label" link at the top of pushed screens. Goes back, or runs onPress when given. */
export default function BackButton({ label, onPress }: { label: string; onPress?: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Back to ${label}`} hitSlop={8}
      onPress={onPress ?? (() => (router.canGoBack() ? router.back() : router.replace("/")))}
      style={{ flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", minHeight: 36 }}>
      <ArrowLeft size={16} color={color.stone500} />
      <T variant="small" weight="medium">{label}</T>
    </Pressable>
  );
}
