/** "Tarsi", the chill tarsier mascot. Original, drawn from simple shapes. */
export default function Mascot({ size = 72, mood = "chill", className }: { size?: number; mood?: "chill" | "happy" | "sad" | "wow"; className?: string }) {
  const mouth =
    mood === "happy" ? "M26 47 q6 6 12 0" : mood === "sad" ? "M26 50 q6 -5 12 0" : mood === "wow" ? "" : "M27 48 q5 3 10 0";
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <ellipse cx="9" cy="17" rx="8" ry="9" fill="#b45309" />
      <ellipse cx="55" cy="17" rx="8" ry="9" fill="#b45309" />
      <ellipse cx="9" cy="17" rx="4" ry="5" fill="#fca5a5" />
      <ellipse cx="55" cy="17" rx="4" ry="5" fill="#fca5a5" />
      <circle cx="32" cy="35" r="24" fill="#ca8a04" />
      <ellipse cx="32" cy="44" rx="14" ry="11" fill="#fde68a" />
      <circle cx="21" cy="30" r="10.5" fill="#fff" />
      <circle cx="43" cy="30" r="10.5" fill="#fff" />
      <circle cx="21" cy="31" r={mood === "wow" ? 7.5 : 6.5} fill="#1c1917" />
      <circle cx="43" cy="31" r={mood === "wow" ? 7.5 : 6.5} fill="#1c1917" />
      <circle cx="23" cy="28.5" r="2" fill="#fff" />
      <circle cx="45" cy="28.5" r="2" fill="#fff" />
      {mood === "chill" && <path d="M10.5 26 h21 M32.5 26 h21" stroke="#ca8a04" strokeWidth="5" />}
      <ellipse cx="32" cy="40" rx="2" ry="1.4" fill="#78350f" />
      {mouth ? <path d={mouth} stroke="#78350f" strokeWidth="2.5" fill="none" strokeLinecap="round" /> : <ellipse cx="32" cy="49" rx="3" ry="3.5" fill="#78350f" />}
    </svg>
  );
}

export function Logo({ small }: { small?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Mascot size={small ? 32 : 44} />
      <span className={`font-display font-extrabold tracking-tight ${small ? "text-xl" : "text-3xl"}`}>
        Slang<span className="text-jeep-500">wise</span>
      </span>
    </span>
  );
}
