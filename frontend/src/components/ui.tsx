import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
export { cx };

type BtnVariant = "primary" | "secondary" | "ghost" | "danger" | "success";
const BTN: Record<BtnVariant, string> = {
  primary: "bg-jeep-500 text-white hover:bg-jeep-600 shadow-[0_4px_0_var(--color-jeep-700)] active:translate-y-[2px] active:shadow-[0_2px_0_var(--color-jeep-700)]",
  secondary: "bg-sun-300 text-ink hover:bg-sun-400 shadow-[0_4px_0_var(--color-sun-600)] active:translate-y-[2px] active:shadow-[0_2px_0_var(--color-sun-600)]",
  success: "bg-banig-500 text-white hover:bg-banig-600 shadow-[0_4px_0_#065f46] active:translate-y-[2px] active:shadow-[0_2px_0_#065f46]",
  danger: "bg-white text-jeep-600 border-2 border-jeep-500 hover:bg-jeep-500/10",
  ghost: "bg-transparent text-ink hover:bg-stone-900/5",
};

export function Button({
  variant = "primary", size = "md", loading, className, children, disabled, ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: "sm" | "md" | "lg"; loading?: boolean }) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-2xl font-extrabold transition select-none",
        "disabled:opacity-50 disabled:cursor-not-allowed disabled:translate-y-0 focus-visible:outline-3 focus-visible:outline-sky-500 focus-visible:outline-offset-2",
        size === "sm" && "px-3 py-1.5 text-sm min-h-9",
        size === "md" && "px-5 py-2.5 min-h-11",
        size === "lg" && "px-6 py-3.5 text-lg min-h-14",
        BTN[variant],
        className,
      )}
    >
      {loading && <Spinner small />}
      {children}
    </button>
  );
}

export function Card({ className, children, ...rest }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={cx("rounded-3xl bg-white border-2 border-stone-200 p-5 shadow-sm", className)}>{children}</div>;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-bold text-stone-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-stone-500">{hint}</span>}
    </label>
  );
}

const inputCls = "w-full rounded-2xl border-2 border-stone-200 bg-white px-4 py-2.5 text-base outline-none focus:border-sky-500 disabled:bg-stone-100";
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(inputCls, p.className)} />;
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={cx(inputCls, "min-h-24", p.className)} />;
export const Select = ({ children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) => (
  <select {...p} className={cx(inputCls, "pr-8", p.className)}>{children}</select>
);

export function Pill({ children, tone = "stone", className }: { children: ReactNode; tone?: "stone" | "sun" | "jeep" | "sky" | "banig"; className?: string }) {
  const tones = {
    stone: "bg-stone-100 text-stone-700",
    sun: "bg-sun-100 text-amber-800",
    jeep: "bg-rose-100 text-jeep-700",
    sky: "bg-sky-100 text-sky-700",
    banig: "bg-emerald-100 text-emerald-800",
  };
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap", tones[tone], className)}>{children}</span>;
}

const STATUS_TONE: Record<string, "stone" | "sun" | "jeep" | "sky" | "banig"> = {
  approved: "banig", published: "banig", live: "banig", passed: "banig", completed: "banig", active: "banig", current: "banig",
  pending_review: "sun", in_review: "sun", beta: "sun", draft: "stone", open: "sky", dated: "sun", ironic: "sky",
  rejected: "jeep", stale: "jeep", archived: "stone", failed: "jeep", coming_soon: "stone", deactivated: "jeep", inactive: "stone",
  ai_draft: "sky", learner_suggestion: "sun",
};
export const StatusPill = ({ status }: { status: string }) => <Pill tone={STATUS_TONE[status] ?? "stone"}>{status.replace(/_/g, " ")}</Pill>;

export function Spinner({ small }: { small?: boolean }) {
  return <span role="status" aria-label="Loading" className={cx("inline-block animate-spin rounded-full border-current border-r-transparent", small ? "h-4 w-4 border-2" : "h-8 w-8 border-4 text-jeep-500")} />;
}
export function Loading({ label = "Saglit lang..." }: { label?: string }) {
  return <div className="flex flex-col items-center justify-center gap-3 py-16 text-stone-500"><Spinner /><span className="font-semibold">{label}</span></div>;
}
export function ErrorNote({ message, onRetry }: { message: string | null; onRetry?: () => void }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex items-center justify-between gap-3 rounded-2xl border-2 border-jeep-500/40 bg-rose-50 px-4 py-3 text-sm font-semibold text-jeep-700">
      <span>{message}</span>
      {onRetry && <Button size="sm" variant="danger" onClick={onRetry}>Try ulit</Button>}
    </div>
  );
}
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-3xl border-2 border-dashed border-stone-300 px-6 py-10 text-center">
      <p className="font-display text-xl font-extrabold text-stone-700">{title}</p>
      {children && <div className="text-sm text-stone-500">{children}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog" aria-modal="true" aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={cx("animate-pop max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-paper p-5 sm:rounded-3xl", wide ? "sm:max-w-4xl" : "sm:max-w-lg")}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-extrabold">{title}</h2>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close">✕</Button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ProgressBar({ value, className, tone = "banig" }: { value: number; className?: string; tone?: "banig" | "sun" | "jeep" }) {
  const color = tone === "banig" ? "bg-banig-500" : tone === "sun" ? "bg-sun-400" : "bg-jeep-500";
  return (
    <div className={cx("h-3 w-full overflow-hidden rounded-full bg-stone-200", className)} role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cx("h-full rounded-full transition-all", color)} style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
    </div>
  );
}

export function ScoreChip({ score }: { score: number }) {
  const tone = score >= 80 ? "bg-banig-500 text-white" : score >= 55 ? "bg-sun-300 text-ink" : "bg-jeep-500 text-white";
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-extrabold", tone)} title="Tunog Tao score">🗣️ {score}</span>;
}

export function PageTitle({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-3xl font-extrabold leading-tight">{title}</h1>
        {subtitle && <p className="text-stone-600">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { value: T; label: string }[] }) {
  return (
    <div role="tablist" className="flex gap-1 overflow-x-auto rounded-2xl bg-stone-100 p-1">
      {items.map((it) => (
        <button
          key={it.value} role="tab" aria-selected={value === it.value} onClick={() => onChange(it.value)}
          className={cx("min-h-10 flex-1 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-extrabold transition",
            value === it.value ? "bg-white text-jeep-600 shadow-sm" : "text-stone-600 hover:text-ink")}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

/** Segmented "dial" used for register and spelling style */
export function Dial<T extends string>({ label, value, onChange, items }: { label: string; value: T; onChange: (v: T) => void; items: { value: T; label: string; sample?: string }[] }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-bold text-stone-700">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {items.map((it) => (
          <button
            type="button" key={it.value} onClick={() => onChange(it.value)} aria-pressed={value === it.value} title={it.sample}
            className={cx("min-h-10 rounded-full border-2 px-3.5 py-1.5 text-sm font-bold transition",
              value === it.value ? "border-jeep-500 bg-jeep-500 text-white" : "border-stone-200 bg-white hover:border-stone-400")}
          >
            {it.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
