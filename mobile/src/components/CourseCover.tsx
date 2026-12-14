import type { ComponentType } from "react";
import { View } from "react-native";
import { BookOpen, Briefcase, Compass, Heart, Landmark, Smartphone, type LucideProps } from "lucide-react-native";
import { color, font } from "@/theme/tokens";
import { T } from "@/components/ui";

const CAT: Record<string, { Icon: ComponentType<LucideProps>; bg: string; fg: string; label: string }> = {
  survival: { Icon: Compass, bg: color.sky100, fg: color.sky700, label: "Survival" },
  relationships: { Icon: Heart, bg: color.rose100, fg: color.rose600, label: "Relationships" },
  modern: { Icon: Smartphone, bg: color.brand100, fg: color.brand700, label: "Modern life" },
  culture: { Icon: Landmark, bg: color.amber100, fg: color.amber700, label: "Culture" },
  work: { Icon: Briefcase, bg: color.emerald100, fg: color.emerald700, label: "Work" },
};
const FALLBACK = { Icon: BookOpen, bg: color.stone100, fg: color.stone600, label: "" };

export const categoryLabel = (c: string) => CAT[c]?.label ?? c;
export const categoryMeta = (c?: string) => (c && CAT[c]) || FALLBACK;

const SIZES = { sm: { box: 40, r: 12, icon: 20 }, md: { box: 48, r: 16, icon: 24 }, lg: { box: 64, r: 16, icon: 32 } } as const;

/** Category-coloured icon tile used as a course's cover. */
export default function CourseCover({ category, size = "md" }: { category?: string; size?: keyof typeof SIZES }) {
  const c = categoryMeta(category);
  const sz = SIZES[size];
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={{ width: sz.box, height: sz.box, borderRadius: sz.r, backgroundColor: c.bg, alignItems: "center", justifyContent: "center" }}>
      <c.Icon size={sz.icon} color={c.fg} />
    </View>
  );
}

const AV = [color.brand600, color.rose500, color.orange500, color.emerald600, color.sky700];
/** Initials avatar with a stable colour per name. */
export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const h = [...name].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const ini = name.split(/\s+/).filter(Boolean).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: AV[h % AV.length], alignItems: "center", justifyContent: "center" }}>
      <T tone={color.white} style={{ fontFamily: font.sansSemibold, fontSize: size * 0.36, lineHeight: size * 0.46 }}>{ini}</T>
    </View>
  );
}
