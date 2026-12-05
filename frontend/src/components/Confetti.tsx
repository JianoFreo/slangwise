import { useMemo } from "react";

const COLORS = ["var(--color-brand-500)", "var(--color-brand-300)", "var(--color-amber-400)", "var(--color-emerald-400)", "var(--color-rose-400)"];

/** One-shot confetti burst from the top centre. Purely decorative. */
export default function Confetti({ count = 60 }: { count?: number }) {
  const bits = useMemo(() => Array.from({ length: count }, (_, i) => ({
    x: (Math.random() - 0.5) * 700,
    y: 250 + Math.random() * 450,
    r: Math.random() * 720 - 360,
    d: 0.9 + Math.random() * 0.9,
    delay: Math.random() * 0.15,
    w: 6 + Math.random() * 6,
    c: COLORS[i % COLORS.length],
    round: Math.random() > 0.6,
  })), [count]);
  if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[90] flex justify-center overflow-visible">
      <style>{`@keyframes confetti-fall { 0% { transform: translate(0,-20px) rotate(0); opacity: 1 } 100% { transform: translate(var(--x), var(--y)) rotate(var(--r)); opacity: 0 } }`}</style>
      {bits.map((b, i) => (
        <span key={i} style={{
          position: "absolute", top: 0, width: b.w, height: b.round ? b.w : b.w * 0.45, background: b.c, borderRadius: b.round ? 999 : 2,
          ["--x" as string]: `${b.x}px`, ["--y" as string]: `${b.y}px`, ["--r" as string]: `${b.r}deg`,
          animation: `confetti-fall ${b.d}s cubic-bezier(.2,.6,.4,1) ${b.delay}s forwards`,
        }} />
      ))}
    </div>
  );
}
