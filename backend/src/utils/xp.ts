export const LEVELS = [
  { code: "turista", name: "Turista", min: 0 },
  { code: "balikbayan", name: "Balikbayan", min: 200 },
  { code: "kapitbahay", name: "Kapitbahay", min: 600 },
  { code: "barkada", name: "Barkada", min: 1500 },
  { code: "pinoy_na_pinoy", name: "Pinoy na Pinoy", min: 3500 },
] as const;

export function levelForXp(xp: number) {
  let idx = 0;
  LEVELS.forEach((l, i) => { if (xp >= l.min) idx = i; });
  const current = LEVELS[idx];
  const next = LEVELS[idx + 1] ?? null;
  return {
    code: current.code,
    name: current.name,
    xp,
    next_level: next?.name ?? null,
    xp_to_next: next ? next.min - xp : 0,
    progress: next ? (xp - current.min) / (next.min - current.min) : 1,
  };
}
