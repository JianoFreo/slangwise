import { Text as RNText, type TextProps, type TextStyle, StyleSheet } from "react-native";
import { color, font } from "@/theme/tokens";

type Variant = "body" | "small" | "xs" | "label" | "title" | "h1" | "h2" | "h3" | "display";
const V: Record<Variant, TextStyle> = {
  body: { fontFamily: font.sans, fontSize: 16, lineHeight: 23, color: color.ink },
  small: { fontFamily: font.sans, fontSize: 14, lineHeight: 20, color: color.stone600 },
  xs: { fontFamily: font.sans, fontSize: 12, lineHeight: 16, color: color.stone500 },
  label: { fontFamily: font.sansMedium, fontSize: 14, lineHeight: 20, color: color.stone700 },
  title: { fontFamily: font.display, fontSize: 18, lineHeight: 24, color: color.ink, letterSpacing: -0.3 },
  h3: { fontFamily: font.display, fontSize: 20, lineHeight: 26, color: color.ink, letterSpacing: -0.4 },
  h2: { fontFamily: font.display, fontSize: 24, lineHeight: 30, color: color.ink, letterSpacing: -0.5 },
  h1: { fontFamily: font.display, fontSize: 30, lineHeight: 36, color: color.ink, letterSpacing: -0.6 },
  display: { fontFamily: font.display, fontSize: 40, lineHeight: 46, color: color.ink, letterSpacing: -0.8 },
};

export interface TProps extends TextProps {
  variant?: Variant;
  weight?: "regular" | "medium" | "semibold" | "bold";
  tone?: string;
  center?: boolean;
}

/** Text with the app's type scale (Inter for body, Plus Jakarta Sans for headings). */
export function T({ variant = "body", weight, tone, center, style, ...rest }: TProps) {
  const w = weight === "medium" ? font.sansMedium : weight === "semibold" ? font.sansSemibold : weight === "bold" ? font.sansBold : undefined;
  return <RNText {...rest} style={[V[variant], w && { fontFamily: w }, tone && { color: tone }, center && s.center, style]} />;
}
const s = StyleSheet.create({ center: { textAlign: "center" } });
