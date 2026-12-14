import { useEffect, useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { color } from "@/theme/tokens";
import { T } from "@/components/ui";

type Mood = "chill" | "happy" | "sad" | "wow";

/** "Bub", the speech-bubble buddy from the web app (frontend/src/components/Mascot.tsx). Blinks now and then. */
export default function Mascot({ size = 72, mood = "chill" }: { size?: number; mood?: Mood }) {
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const loop = () => {
      t = setTimeout(() => { setBlink(true); setTimeout(() => setBlink(false), 140); loop(); }, 2600 + Math.random() * 2600);
    };
    loop();
    return () => clearTimeout(t);
  }, []);
  const mouth = mood === "happy" ? "M25 41 q7 7 14 0" : mood === "sad" ? "M26 44 q6 -5 12 0" : mood === "wow" ? "" : "M27 42 q5 3 10 0";
  const eyeR = mood === "wow" ? 4.2 : 3.6;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: size, height: size }}>
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <LinearGradient id="bub-g" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={color.brand400} />
          <Stop offset="1" stopColor={color.brand700} />
        </LinearGradient>
      </Defs>
      <Path d="M32 6c14.9 0 26 9.8 26 23s-11.1 23-26 23c-2.6 0-5.1-.3-7.4-.9L13 57l2.6-10.3C9.6 42.5 6 36.2 6 29 6 15.8 17.1 6 32 6z" fill="url(#bub-g)" />
      <Ellipse cx="24" cy="17" rx="7" ry="3.5" fill="#fff" opacity={0.18} />
      <Ellipse cx="24" cy="29" rx={eyeR} ry={blink ? 0.6 : eyeR + 0.6} fill="#fff" />
      <Ellipse cx="40" cy="29" rx={eyeR} ry={blink ? 0.6 : eyeR + 0.6} fill="#fff" />
      {mood === "happy" && <><Circle cx="18" cy="36" r="2.6" fill="#fda4af" opacity={0.7} /><Circle cx="46" cy="36" r="2.6" fill="#fda4af" opacity={0.7} /></>}
      {mouth ? <Path d={mouth} stroke="#fff" strokeWidth={2.6} fill="none" strokeLinecap="round" /> : <Ellipse cx="32" cy="42" rx="3" ry="3.4" fill="#fff" />}
    </Svg>
    </View>
  );
}

export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Rect width="64" height="64" rx="16" fill={color.brand600} />
      <Path d="M32 14c10.5 0 18 6.6 18 15.5S42.5 45 32 45c-1.8 0-3.5-.2-5.1-.6L19 49l1.8-7C16.6 39 14 34.6 14 29.5 14 20.6 21.5 14 32 14z" fill="#fff" />
      <Circle cx="26" cy="29.5" r="2.6" fill={color.brand600} />
      <Circle cx="38" cy="29.5" r="2.6" fill={color.brand600} />
    </Svg>
  );
}

export function Logo({ small, light }: { small?: boolean; light?: boolean }) {
  return (
    <View accessibilityRole="header" accessibilityLabel="Slangwise" style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <LogoMark size={small ? 28 : 36} />
      <T variant={small ? "title" : "h2"} tone={light ? color.white : color.ink}>Slangwise</T>
    </View>
  );
}
