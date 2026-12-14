import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { ChevronDown, ChevronUp } from "lucide-react-native";
import { color } from "@/theme/tokens";

/**
 * Phone replacement for frontend/src/components/DragList.tsx: the same items/getId/onReorder/render contract,
 * with move up / move down buttons (the keyboard path DragList already offers) instead of dragging.
 */
export default function ReorderList<T>({ items, getId, onReorder, render, gap = 8 }: {
  items: T[]; getId: (item: T) => string; onReorder: (ids: string[]) => void; render: (item: T, handle: ReactNode) => ReactNode; gap?: number;
}) {
  const ids = items.map(getId);
  const move = (i: number, d: -1 | 1) => {
    const next = [...ids];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onReorder(next);
  };
  return (
    <View style={{ gap }}>
      {items.map((item, i) => {
        const handle = (
          <View style={{ gap: 2 }}>
            {([[-1, ChevronUp, "up"], [1, ChevronDown, "down"]] as const).map(([d, Icon, word]) => {
              const disabled = d === -1 ? i === 0 : i === items.length - 1;
              return (
                <Pressable key={word} accessibilityRole="button" accessibilityLabel={`Move ${word}`} disabled={disabled} hitSlop={4} onPress={() => move(i, d)}
                  style={{ width: 28, height: 22, alignItems: "center", justifyContent: "center", opacity: disabled ? 0.25 : 1 }}>
                  <Icon size={18} color={color.stone500} />
                </Pressable>
              );
            })}
          </View>
        );
        return <View key={getId(item)}>{render(item, handle)}</View>;
      })}
    </View>
  );
}
