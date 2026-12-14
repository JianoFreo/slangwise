import { View } from "react-native";
import { T } from "@/components/ui";
import { color } from "@/theme/tokens";

/** Tiny markdown (same rules as the web Md): **bold**, *italic*, blank-line paragraphs. */
export default function Md({ text }: { text: string }) {
  return (
    <View style={{ gap: 8 }}>
      {text.split(/\n{2,}/).map((para, i) => (
        <T key={i} tone={color.stone700}>
          {para.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((seg, j) =>
            seg.startsWith("**") ? <T key={j} weight="bold" tone={color.stone700}>{seg.slice(2, -2)}</T>
              : seg.startsWith("*") && seg.length > 2 ? <T key={j} tone={color.stone700} style={{ fontStyle: "italic" }}>{seg.slice(1, -1)}</T>
                : seg)}
        </T>
      ))}
    </View>
  );
}
