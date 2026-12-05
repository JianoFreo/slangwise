import { useEffect, useRef, useState } from "react";

type Mood = "chill" | "happy" | "sad" | "wow";

/** "Bub", a speech-bubble buddy. Eyes follow the pointer and blink now and then. */
export default function Mascot({ size = 72, mood = "chill", className, track = true }: { size?: number; mood?: Mood; className?: string; track?: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  const [look, setLook] = useState({ x: 0, y: 0 });
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    if (!track) return;
    const onMove = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const d = Math.max(1, Math.hypot(dx, dy));
      const k = Math.min(1, d / 300);
      setLook({ x: (dx / d) * 2.2 * k, y: (dy / d) * 2.2 * k });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [track]);

  useEffect(() => {
    let t: number;
    const loop = () => {
      t = window.setTimeout(() => { setBlink(true); window.setTimeout(() => setBlink(false), 140); loop(); }, 2600 + Math.random() * 2600);
    };
    loop();
    return () => window.clearTimeout(t);
  }, []);

  const mouth =
    mood === "happy" ? "M25 41 q7 7 14 0" : mood === "sad" ? "M26 44 q6 -5 12 0" : mood === "wow" ? "" : "M27 42 q5 3 10 0";
  const eyeR = mood === "wow" ? 4.2 : 3.6;

  return (
    <svg ref={ref} width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="bub-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--color-brand-400)" />
          <stop offset="1" stopColor="var(--color-brand-700)" />
        </linearGradient>
      </defs>
      <path d="M32 6c14.9 0 26 9.8 26 23s-11.1 23-26 23c-2.6 0-5.1-.3-7.4-.9L13 57l2.6-10.3C9.6 42.5 6 36.2 6 29 6 15.8 17.1 6 32 6z" fill="url(#bub-g)" />
      <ellipse cx="24" cy="17" rx="7" ry="3.5" fill="#fff" opacity=".18" />
      <g transform={`translate(${look.x} ${look.y})`} style={{ transition: "transform 120ms ease-out" }}>
        <ellipse cx="24" cy="29" rx={eyeR} ry={blink ? 0.6 : eyeR + 0.6} fill="#fff" />
        <ellipse cx="40" cy="29" rx={eyeR} ry={blink ? 0.6 : eyeR + 0.6} fill="#fff" />
      </g>
      {mood === "happy" && <><circle cx="18" cy="36" r="2.6" fill="#fda4af" opacity=".7" /><circle cx="46" cy="36" r="2.6" fill="#fda4af" opacity=".7" /></>}
      {mouth ? <path d={mouth} stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" /> : <ellipse cx="32" cy="42" rx="3" ry="3.4" fill="#fff" />}
    </svg>
  );
}

export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="var(--color-brand-600)" />
      <path d="M32 14c10.5 0 18 6.6 18 15.5S42.5 45 32 45c-1.8 0-3.5-.2-5.1-.6L19 49l1.8-7C16.6 39 14 34.6 14 29.5 14 20.6 21.5 14 32 14z" fill="#fff" />
      <circle cx="26" cy="29.5" r="2.6" fill="var(--color-brand-600)" />
      <circle cx="38" cy="29.5" r="2.6" fill="var(--color-brand-600)" />
    </svg>
  );
}

export function Logo({ small }: { small?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark size={small ? 28 : 36} />
      <span className={`font-display font-bold tracking-tight text-ink ${small ? "text-lg" : "text-2xl"}`}>Slangwise</span>
    </span>
  );
}
