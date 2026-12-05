import {
  Children, Fragment, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState,
  type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactElement, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import { AlertCircle, Check, CheckCircle2, ChevronDown, Info, Loader2, MessageCircle, RotateCcw, X } from "lucide-react";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
export { cx };

/* ------------------------------------------------------------------ Button */

type BtnVariant = "primary" | "secondary" | "ghost" | "danger" | "success" | "soft";
const BTN: Record<BtnVariant, string> = {
  primary: "bg-brand-600 text-white shadow-[0_1px_2px_rgb(24_24_27/0.1),inset_0_1px_0_rgb(255_255_255/0.15)] hover:bg-brand-700",
  secondary: "bg-white text-ink ring-1 ring-inset ring-stone-200 shadow-soft hover:bg-stone-50 hover:ring-stone-300",
  soft: "bg-brand-50 text-brand-700 hover:bg-brand-100",
  success: "bg-emerald-600 text-white shadow-soft hover:bg-emerald-700",
  danger: "bg-white text-rose-700 ring-1 ring-inset ring-rose-200 hover:bg-rose-50 hover:ring-rose-300",
  ghost: "bg-transparent text-stone-700 hover:bg-stone-900/5 hover:text-ink",
};

export function Button({
  variant = "primary", size = "md", loading, className, children, disabled, ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: "sm" | "md" | "lg"; loading?: boolean }) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(
        "relative inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-[background-color,box-shadow,transform,color] duration-150 select-none",
        "active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500",
        size === "sm" && "min-h-9 px-3 text-sm [&_svg]:size-4",
        size === "md" && "min-h-11 px-4 text-[15px] [&_svg]:size-[18px]",
        size === "lg" && "min-h-13 px-6 text-base [&_svg]:size-5",
        BTN[variant],
        className,
      )}
    >
      {loading && <Loader2 className="animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ Card */

export function Card({ className, children, interactive, ...rest }: { className?: string; children: ReactNode; interactive?: boolean } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...rest}
      className={cx(
        "rounded-2xl border border-stone-200/80 bg-white p-5 shadow-soft",
        interactive && "cursor-pointer transition duration-200 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-lift",
        className,
      )}
    >
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ Form controls */

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string | null; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-stone-700">{label}</span>
      {children}
      {error ? (
        <span className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-700"><AlertCircle className="size-3.5" aria-hidden />{error}</span>
      ) : hint ? <span className="mt-1.5 block text-xs text-stone-500">{hint}</span> : null}
    </label>
  );
}

const inputCls =
  "w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-[15px] text-ink shadow-soft outline-none transition " +
  "placeholder:text-stone-400 hover:border-stone-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 " +
  "disabled:cursor-not-allowed disabled:bg-stone-50 disabled:text-stone-500 aria-[invalid=true]:border-rose-400 aria-[invalid=true]:ring-rose-500/15";
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(inputCls, p.type === "checkbox" && "w-auto accent-brand-600", p.className)} />;
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={cx(inputCls, "min-h-24 resize-y leading-relaxed", p.className)} />;

/* Custom listbox that keeps the <select> API: <Select value onChange={(e) => e.target.value}><option/>...</Select> */
interface Opt { value: string; label: ReactNode; text: string; disabled?: boolean }
function collectOptions(children: ReactNode, out: Opt[] = []): Opt[] {
  Children.forEach(children, (ch) => {
    if (!isValidElement(ch)) return;
    const el = ch as ReactElement<{ value?: string | number; children?: ReactNode; disabled?: boolean }>;
    if (el.type === Fragment || el.type === "optgroup") { collectOptions(el.props.children, out); return; }
    if (el.type === "option") {
      const label = el.props.children;
      const text = Children.toArray(label).map((c) => (typeof c === "string" || typeof c === "number" ? String(c) : "")).join("");
      out.push({ value: String(el.props.value ?? text), label, text, disabled: el.props.disabled });
    }
  });
  return out;
}

export function Select({ children, value, onChange, disabled, className, id, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  const opts = collectOptions(children);
  const current = String(value ?? opts[0]?.value ?? "");
  const selected = opts.find((o) => o.value === current);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ s: "", t: 0 });
  const listId = useId();

  const place = useCallback(() => { if (btn.current) setRect(btn.current.getBoundingClientRect()); }, []);
  useLayoutEffect(() => {
    if (!open) return;
    place();
    setActive(Math.max(0, opts.findIndex((o) => o.value === current)));
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => { window.removeEventListener("resize", place); window.removeEventListener("scroll", place, true); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!btn.current?.contains(t) && !list.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);
  useEffect(() => { if (open) list.current?.children[active]?.scrollIntoView({ block: "nearest" }); }, [active, open]);

  const choose = (o: Opt) => {
    if (o.disabled) return;
    setOpen(false);
    btn.current?.focus();
    if (o.value !== current) onChange?.({ target: { value: o.value }, currentTarget: { value: o.value } } as unknown as React.ChangeEvent<HTMLSelectElement>);
  };
  const step = (from: number, dir: 1 | -1) => {
    let i = from;
    for (let n = 0; n < opts.length; n++) { i = (i + dir + opts.length) % opts.length; if (!opts[i].disabled) return i; }
    return from;
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!open && ["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); setOpen(true); return; }
    if (!open) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => step(a, 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => step(a, -1)); }
    else if (e.key === "Home") { e.preventDefault(); setActive(step(-1, 1)); }
    else if (e.key === "End") { e.preventDefault(); setActive(step(opts.length, -1)); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (opts[active]) choose(opts[active]); }
    else if (e.key === "Escape" || e.key === "Tab") { if (e.key === "Escape") e.preventDefault(); setOpen(false); }
    else if (e.key.length === 1) {
      const now = Date.now();
      typed.current = { s: (now - typed.current.t > 600 ? "" : typed.current.s) + e.key.toLowerCase(), t: now };
      const i = opts.findIndex((o) => !o.disabled && o.text.toLowerCase().startsWith(typed.current.s));
      if (i >= 0) setActive(i);
    }
  };

  const below = rect ? window.innerHeight - rect.bottom > 260 || rect.top < 260 : true;
  return (
    <>
      <button
        ref={btn} id={id} type="button" disabled={disabled}
        aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined}
        aria-label={rest["aria-label"]}
        onClick={() => setOpen((o) => !o)} onKeyDown={onKey}
        className={cx(inputCls, "flex items-center justify-between gap-2 text-left", open && "border-brand-500 ring-4 ring-brand-500/15", className)}
      >
        <span className={cx("truncate", !selected && "text-stone-400")}>{selected?.label ?? "Select..."}</span>
        <ChevronDown aria-hidden className={cx("size-4 shrink-0 text-stone-400 transition-transform duration-200", open && "rotate-180")} />
      </button>
      {open && rect && createPortal(
        <ul
          ref={list} id={listId} role="listbox" tabIndex={-1}
          aria-activedescendant={`${listId}-${active}`}
          style={{ position: "fixed", left: rect.left, width: Math.max(rect.width, 180), ...(below ? { top: rect.bottom + 6 } : { bottom: window.innerHeight - rect.top + 6 }) }}
          className="z-[70] max-h-64 animate-pop overflow-y-auto rounded-xl border border-stone-200 bg-white p-1 shadow-lift"
        >
          {opts.map((o, i) => (
            <li
              key={o.value + i} id={`${listId}-${i}`} role="option" aria-selected={o.value === current} aria-disabled={o.disabled || undefined}
              onPointerEnter={() => setActive(i)} onClick={() => choose(o)}
              className={cx(
                "flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm",
                i === active && "bg-stone-100",
                o.value === current && "font-semibold text-brand-700",
                o.disabled && "cursor-not-allowed opacity-40",
              )}
            >
              <span className="truncate">{o.label}</span>
              {o.value === current && <Check className="size-4 shrink-0" aria-hidden />}
            </li>
          ))}
        </ul>,
        document.body,
      )}
    </>
  );
}

/* ------------------------------------------------------------------ Pills */

type Tone = "stone" | "amber" | "rose" | "brand" | "emerald";
type LegacyTone = "sun" | "jeep" | "sky" | "banig";
const LEGACY: Record<LegacyTone, Tone> = { sun: "amber", jeep: "rose", sky: "brand", banig: "emerald" };
const toneOf = (t: Tone | LegacyTone): Tone => (t in LEGACY ? LEGACY[t as LegacyTone] : (t as Tone));
const TONES: Record<Tone, string> = {
  stone: "bg-stone-100 text-stone-700 ring-stone-200",
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  rose: "bg-rose-50 text-rose-700 ring-rose-200",
  brand: "bg-brand-50 text-brand-700 ring-brand-200",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};
export function Pill({ children, tone = "stone", className }: { children: ReactNode; tone?: Tone | LegacyTone; className?: string }) {
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset [&_svg]:size-3.5", TONES[toneOf(tone)], className)}>{children}</span>;
}

const STATUS_TONE: Record<string, Tone> = {
  approved: "emerald", published: "emerald", live: "emerald", passed: "emerald", completed: "emerald", active: "emerald", current: "emerald",
  pending_review: "amber", in_review: "amber", beta: "amber", draft: "stone", open: "brand", dated: "amber", ironic: "brand",
  rejected: "rose", stale: "rose", archived: "stone", failed: "rose", coming_soon: "stone", deactivated: "rose", inactive: "stone",
  ai_draft: "brand", learner_suggestion: "amber",
};
export const StatusPill = ({ status }: { status: string }) => {
  const tone = STATUS_TONE[status] ?? "stone";
  return (
    <Pill tone={tone}>
      <span aria-hidden className={cx("size-1.5 rounded-full", { stone: "bg-stone-400", amber: "bg-amber-500", rose: "bg-rose-500", brand: "bg-brand-500", emerald: "bg-emerald-500" }[tone])} />
      {status.replace(/_/g, " ")}
    </Pill>
  );
};

/* ------------------------------------------------------------------ Feedback */

export function Spinner({ small }: { small?: boolean }) {
  return <Loader2 role="status" aria-label="Loading" className={cx("animate-spin", small ? "size-4" : "size-7 text-brand-600")} />;
}

/** Skeleton placeholder rows while data loads. */
export function Loading({ label = "Loading", rows = 3 }: { label?: string; rows?: number }) {
  return (
    <div role="status" aria-label={label} className="space-y-3 py-2">
      <div className="skeleton h-8 w-48" />
      {Array.from({ length: rows }, (_, i) => <div key={i} className="skeleton h-20 w-full" style={{ opacity: 1 - i * 0.2 }} />)}
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function ErrorNote({ message, onRetry }: { message: string | null; onRetry?: () => void }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex animate-fade-up items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
      <AlertCircle className="size-5 shrink-0 text-rose-600" aria-hidden />
      <span className="flex-1 font-medium">{message}</span>
      {onRetry && <Button size="sm" variant="danger" onClick={onRetry}><RotateCcw aria-hidden />Retry</Button>}
    </div>
  );
}

export function Empty({ title, children, icon }: { title: string; children?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex animate-fade-up flex-col items-center gap-3 rounded-2xl border border-dashed border-stone-300 bg-white/60 px-6 py-12 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-stone-100 text-stone-500 [&_svg]:size-6">{icon ?? <MessageCircle aria-hidden />}</span>
      <p className="font-display text-lg font-bold text-ink">{title}</p>
      {children && <div className="max-w-sm text-sm text-stone-500">{children}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ Modal */

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const panel = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const first = panel.current?.querySelector<HTMLElement>("input,textarea,button:not([data-close]),[tabindex]:not([tabindex='-1'])");
    (first ?? panel.current)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("[role=listbox]")) closeRef.current();
      if (e.key === "Tab" && panel.current) {
        const f = panel.current.querySelectorAll<HTMLElement>("a[href],button:not(:disabled),input:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex='-1'])");
        if (!f.length) return;
        const a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = overflow; prev?.focus?.(); };
  }, [open]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex animate-fade-in items-end justify-center bg-stone-950/40 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div
        ref={panel} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}
        className={cx(
          "max-h-[92vh] w-full animate-slide-up overflow-y-auto rounded-t-3xl bg-white p-5 shadow-pop outline-none sm:animate-pop sm:rounded-2xl sm:p-6",
          wide ? "sm:max-w-4xl" : "sm:max-w-lg",
        )}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-stone-200 sm:hidden" aria-hidden />
        <div className="mb-5 flex items-start justify-between gap-3">
          <h2 className="font-display text-xl font-bold">{title}</h2>
          <button data-close onClick={onClose} aria-label="Close" className="-m-1 grid size-9 place-items-center rounded-lg text-stone-500 transition hover:bg-stone-100 hover:text-ink">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/* ------------------------------------------------------------------ Toasts */

type ToastTone = "success" | "error" | "info";
interface ToastItem { id: number; message: string; tone: ToastTone }
let toastListeners: ((t: ToastItem[]) => void)[] = [];
let toasts: ToastItem[] = [];
let toastSeq = 0;
const emit = () => toastListeners.forEach((l) => l([...toasts]));
function pushToast(message: string, tone: ToastTone) {
  const id = ++toastSeq;
  toasts = [...toasts.slice(-3), { id, message, tone }];
  emit();
  window.setTimeout(() => { toasts = toasts.filter((t) => t.id !== id); emit(); }, 3600);
}
export const toast = {
  success: (m: string) => pushToast(m, "success"),
  error: (m: string) => pushToast(m, "error"),
  info: (m: string) => pushToast(m, "info"),
};

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => { toastListeners.push(setItems); return () => { toastListeners = toastListeners.filter((l) => l !== setItems); }; }, []);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[80] flex flex-col items-center gap-2 px-4 md:bottom-6">
      {items.map((t) => (
        <div key={t.id} className="pointer-events-auto flex animate-fade-up items-center gap-2.5 rounded-xl bg-ink px-4 py-3 text-sm font-medium text-white shadow-pop">
          {t.tone === "success" ? <CheckCircle2 className="size-5 text-emerald-400" aria-hidden /> : t.tone === "error" ? <AlertCircle className="size-5 text-rose-400" aria-hidden /> : <Info className="size-5 text-brand-300" aria-hidden />}
          {t.message}
          <button onClick={() => { toasts = toasts.filter((x) => x.id !== t.id); emit(); }} aria-label="Dismiss" className="-mr-1 ml-1 rounded p-0.5 text-white/60 hover:text-white">
            <X className="size-4" aria-hidden />
          </button>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ Progress & numbers */

export function ProgressBar({ value, className, tone: t = "emerald" }: { value: number; className?: string; tone?: "emerald" | "amber" | "brand" | LegacyTone }) {
  const tone = toneOf(t as Tone);
  const color = tone === "emerald" ? "bg-emerald-500" : tone === "amber" ? "bg-amber-400" : "bg-brand-600";
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div className={cx("h-2.5 w-full overflow-hidden rounded-full bg-stone-200/70", className)} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cx("h-full rounded-full transition-[width] duration-700 ease-[var(--ease-out-soft)]", color)} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Number that counts up to its value when it appears or changes. */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const [shown, setShown] = useState(value);
  const from = useRef(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setShown(value); from.current = value; return; }
    const start = performance.now(), a = from.current, dur = 700;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      setShown(Math.round(a + (value - a) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick); else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span className={cx("tabular-nums", className)}>{shown.toLocaleString()}</span>;
}

export function ScoreChip({ score }: { score: number }) {
  const tone = score >= 80 ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : score >= 55 ? "bg-amber-50 text-amber-800 ring-amber-200" : "bg-rose-50 text-rose-700 ring-rose-200";
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ring-1 ring-inset", tone)} title="Natural-sounding score">
      <MessageCircle className="size-3" aria-hidden />{score}
    </span>
  );
}

/* ------------------------------------------------------------------ Layout bits */

export function PageTitle({ title, subtitle, actions, eyebrow }: { title: string; subtitle?: string; actions?: ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-6 flex animate-fade-up flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-xs font-semibold tracking-wide text-brand-600 uppercase">{eyebrow}</p>}
        <h1 className="font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-prose text-stone-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** Segmented control with a sliding indicator. */
export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { value: T; label: ReactNode }[] }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [ind, setInd] = useState<{ left: number; width: number } | null>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const el = wrap.current?.querySelector<HTMLElement>("[aria-selected=true]");
      if (el) setInd({ left: el.offsetLeft, width: el.offsetWidth });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [value, items.length]);
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const n = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!n) return;
    const next = items[(i + n + items.length) % items.length];
    onChange(next.value);
    wrap.current?.querySelectorAll<HTMLElement>("[role=tab]")[(i + n + items.length) % items.length]?.focus();
  };
  return (
    <div ref={wrap} role="tablist" className="relative flex gap-1 overflow-x-auto rounded-xl bg-stone-200/60 p-1">
      {ind && <span aria-hidden className="absolute top-1 bottom-1 rounded-lg bg-white shadow-soft transition-all duration-300 ease-[var(--ease-out-soft)]" style={{ left: ind.left, width: ind.width }} />}
      {items.map((it, i) => (
        <button
          key={it.value} role="tab" aria-selected={value === it.value} tabIndex={value === it.value ? 0 : -1}
          onClick={() => onChange(it.value)} onKeyDown={(e) => onKey(e, i)}
          className={cx("relative z-10 inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors [&_svg]:size-4",
            value === it.value ? "text-ink" : "text-stone-500 hover:text-ink")}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

/** Chip group used for register and spelling style. */
export function Dial<T extends string>({ label, value, onChange, items }: { label: string; value: T; onChange: (v: T) => void; items: { value: T; label: ReactNode; sample?: string }[] }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-stone-700">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {items.map((it) => (
          <button
            type="button" key={it.value} onClick={() => onChange(it.value)} aria-pressed={value === it.value} title={it.sample}
            className={cx("inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 ring-inset transition active:scale-95 [&_svg]:size-4",
              value === it.value ? "bg-ink text-white ring-ink" : "bg-white text-stone-700 ring-stone-200 hover:bg-stone-50 hover:ring-stone-300")}
          >
            {value === it.value && <Check aria-hidden className="animate-bounce-in" />}
            {it.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Square tile holding an icon, for headers and list rows. */
export function IconTile({ children, tone = "brand", className }: { children: ReactNode; tone?: Tone; className?: string }) {
  const t = { stone: "bg-stone-100 text-stone-600", amber: "bg-amber-100 text-amber-700", rose: "bg-rose-100 text-rose-600", brand: "bg-brand-100 text-brand-700", emerald: "bg-emerald-100 text-emerald-700" }[tone];
  return <span className={cx("grid size-10 shrink-0 place-items-center rounded-xl [&_svg]:size-5", t, className)}>{children}</span>;
}
