import { BookOpen, Briefcase, Compass, Heart, Landmark, Smartphone } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "./ui";

const CAT: Record<string, { icon: ReactNode; cls: string; label: string }> = {
  survival: { icon: <Compass />, cls: "from-sky-100 to-sky-200/70 text-sky-700", label: "Survival" },
  relationships: { icon: <Heart />, cls: "from-rose-100 to-rose-200/70 text-rose-600", label: "Relationships" },
  modern: { icon: <Smartphone />, cls: "from-brand-100 to-brand-200/70 text-brand-700", label: "Modern life" },
  culture: { icon: <Landmark />, cls: "from-amber-100 to-amber-200/70 text-amber-700", label: "Culture" },
  work: { icon: <Briefcase />, cls: "from-emerald-100 to-emerald-200/70 text-emerald-700", label: "Work" },
};
export const categoryLabel = (c: string) => CAT[c]?.label ?? c;
export const categoryIcon = (c: string) => CAT[c]?.icon ?? <BookOpen />;

/** Category-coloured icon tile used as a course's cover. */
export default function CourseCover({ category, size = "md", className }: { category?: string; size?: "sm" | "md" | "lg"; className?: string }) {
  const c = (category && CAT[category]) || { icon: <BookOpen />, cls: "from-stone-100 to-stone-200/70 text-stone-600" };
  return (
    <span aria-hidden className={cx(
      "grid shrink-0 place-items-center bg-linear-to-br",
      size === "sm" && "size-10 rounded-xl [&_svg]:size-5",
      size === "md" && "size-12 rounded-2xl [&_svg]:size-6",
      size === "lg" && "size-16 rounded-2xl [&_svg]:size-8",
      c.cls, className,
    )}>{c.icon}</span>
  );
}

const AV = ["from-brand-400 to-brand-700", "from-rose-400 to-rose-600", "from-amber-400 to-orange-600", "from-emerald-400 to-emerald-700", "from-sky-400 to-sky-700"];
/** Initials avatar with a stable colour per name. */
export function Avatar({ name, size = 40, className }: { name: string; size?: number; className?: string }) {
  const h = [...name].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const ini = name.split(/\s+/).filter(Boolean).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  return (
    <span aria-hidden style={{ width: size, height: size, fontSize: size * 0.36 }}
      className={cx("grid shrink-0 place-items-center rounded-full bg-linear-to-br font-semibold text-white", AV[h % AV.length], className)}>{ini}</span>
  );
}
