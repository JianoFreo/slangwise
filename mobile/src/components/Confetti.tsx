import { useEffect, useMemo, useRef } from "react";
import { Animated, Dimensions, Easing, StyleSheet, View } from "react-native";
import { color } from "@/theme/tokens";

const COLORS = [color.brand500, color.amber400, color.emerald500, color.rose400, color.sky700];

/** One-shot confetti burst for passed lessons and final chats. */
export default function Confetti({ pieces = 40 }: { pieces?: number }) {
  const { width, height } = Dimensions.get("window");
  const t = useRef(new Animated.Value(0)).current;
  const bits = useMemo(() => Array.from({ length: pieces }, (_, i) => ({
    x: Math.random() * width,
    drift: (Math.random() - 0.5) * 120,
    rot: Math.random() * 720,
    delay: Math.random() * 0.25,
    size: 6 + Math.random() * 6,
    c: COLORS[i % COLORS.length],
  })), [pieces, width]);
  useEffect(() => {
    Animated.timing(t, { toValue: 1, duration: 2200, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [t]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {bits.map((b, i) => {
        const p = t.interpolate({ inputRange: [0, b.delay, 1], outputRange: [0, 0, 1], extrapolate: "clamp" });
        return (
          <Animated.View key={i} style={{
            position: "absolute", left: b.x, top: -20, width: b.size, height: b.size * 0.5, borderRadius: 2, backgroundColor: b.c,
            opacity: t.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
            transform: [
              { translateY: p.interpolate({ inputRange: [0, 1], outputRange: [0, height * 0.8] }) },
              { translateX: p.interpolate({ inputRange: [0, 1], outputRange: [0, b.drift] }) },
              { rotate: p.interpolate({ inputRange: [0, 1], outputRange: ["0deg", `${b.rot}deg`] }) },
            ],
          }} />
        );
      })}
    </View>
  );
}
