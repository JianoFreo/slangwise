import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import {
  ActivityIndicator, Animated, Easing, KeyboardAvoidingView, Modal as RNModal, Platform, Pressable, ScrollView, StyleSheet,
  TextInput, View, type PressableProps, type StyleProp, type TextInputProps, type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AlertCircle, Check, CheckCircle2, ChevronDown, Inbox, MessageCircle, RotateCw, X } from "lucide-react-native";
import { color, font, radius, shadow, toneColors, type Tone } from "@/theme/tokens";
import { T } from "./Text";

export { T } from "./Text";
export type { Tone } from "@/theme/tokens";

/* ------------------------------------------------------------------ Button */

type Variant = "primary" | "secondary" | "ghost" | "success" | "danger";
type Size = "sm" | "md" | "lg";
const BTN: Record<Variant, { bg: string; fg: string; border?: string; pressed: string }> = {
  primary: { bg: color.brand600, fg: color.white, pressed: color.brand700 },
  secondary: { bg: color.white, fg: color.ink, border: color.stone200, pressed: color.stone100 },
  ghost: { bg: "transparent", fg: color.stone700, pressed: color.stone100 },
  success: { bg: color.emerald600, fg: color.white, pressed: color.emerald700 },
  danger: { bg: color.rose600, fg: color.white, pressed: color.rose700 },
};
const SIZE: Record<Size, { h: number; px: number; fs: number; icon: number }> = {
  sm: { h: 36, px: 12, fs: 14, icon: 16 },
  md: { h: 44, px: 16, fs: 15, icon: 18 },
  lg: { h: 52, px: 20, fs: 16, icon: 20 },
};

export interface ButtonProps extends Omit<PressableProps, "children" | "style"> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: (p: { color: string; size: number }) => ReactNode;
  iconRight?: (p: { color: string; size: number }) => ReactNode;
  children?: ReactNode;
  full?: boolean;
  style?: StyleProp<ViewStyle>;
}
export function Button({ variant = "primary", size = "md", loading, disabled, icon, iconRight, children, full, style, ...rest }: ButtonProps) {
  const v = BTN[variant];
  const sz = SIZE[size];
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      {...rest}
      style={({ pressed }) => [
        s.btn,
        { minHeight: sz.h, paddingHorizontal: sz.px, backgroundColor: pressed ? v.pressed : v.bg, borderColor: v.border ?? "transparent" },
        variant === "secondary" && shadow.soft,
        full && s.full,
        off && s.disabled,
        pressed && s.pressed,
        style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={v.fg} /> : icon?.({ color: v.fg, size: sz.icon })}
      {typeof children === "string" || typeof children === "number"
        ? <T weight="semibold" style={{ color: v.fg, fontSize: sz.fs }} numberOfLines={1}>{children}</T>
        : children}
      {!loading && iconRight?.({ color: v.fg, size: sz.icon })}
    </Pressable>
  );
}

/* ------------------------------------------------------------------ Card */

export function Card({ children, style, onPress, padded = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; padded?: boolean }) {
  const body = [s.card, padded && s.cardPad, style];
  if (!onPress) return <View style={body}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [body, pressed && s.cardPressed]}>
      {children}
    </Pressable>
  );
}

/* ------------------------------------------------------------------ Form controls */

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string | null; children: ReactNode }) {
  return (
    <View style={s.field}>
      <T variant="label">{label}</T>
      {children}
      {error ? <T variant="xs" tone={color.rose700}>{error}</T> : hint ? <T variant="xs">{hint}</T> : null}
    </View>
  );
}

export function Input({ style, multiline, ...p }: TextInputProps) {
  const [focus, setFocus] = useState(false);
  return (
    <TextInput
      placeholderTextColor={color.stone400}
      {...p}
      multiline={multiline}
      onFocus={(e) => { setFocus(true); p.onFocus?.(e); }}
      onBlur={(e) => { setFocus(false); p.onBlur?.(e); }}
      style={[s.input, multiline && s.textarea, focus && s.inputFocus, p.editable === false && s.inputOff, style]}
    />
  );
}
export const Textarea = (p: TextInputProps) => <Input multiline textAlignVertical="top" {...p} />;

export interface Option<V extends string> { value: V; label: string; disabled?: boolean }
/** Native picker replacement: a field that opens a bottom sheet of options. */
export function Select<V extends string>({ value, onChange, options, placeholder = "Choose...", disabled, label }: {
  value: V | ""; onChange: (v: V) => void; options: Option<V>[]; placeholder?: string; disabled?: boolean; label?: string;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={label ?? placeholder} disabled={disabled} onPress={() => setOpen(true)}
        style={[s.input, s.select, disabled && s.inputOff]}>
        <T numberOfLines={1} style={{ flex: 1 }} tone={current ? color.ink : color.stone400}>{current?.label ?? placeholder}</T>
        <ChevronDown size={18} color={color.stone400} />
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)} title={label ?? placeholder}>
        {options.map((o) => {
          const on = o.value === value;
          return (
            <Pressable key={o.value} disabled={o.disabled} onPress={() => { onChange(o.value); setOpen(false); }}
              style={({ pressed }) => [s.option, on && s.optionOn, pressed && { backgroundColor: color.stone100 }, o.disabled && s.disabled]}>
              <T style={{ flex: 1 }} weight={on ? "semibold" : "regular"} tone={on ? color.brand700 : color.ink}>{o.label}</T>
              {on && <Check size={18} color={color.brand600} />}
            </Pressable>
          );
        })}
      </Sheet>
    </>
  );
}

/** On/off switch row. */
export function Toggle({ value, onChange, label, hint }: { value: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: value }} onPress={() => onChange(!value)} style={s.toggleRow}>
      <View style={{ flex: 1 }}>
        <T weight="semibold" variant="small" tone={color.ink}>{label}</T>
        {hint && <T variant="xs">{hint}</T>}
      </View>
      <View style={[s.track, value && s.trackOn]}><View style={[s.knob, value && s.knobOn]} /></View>
    </Pressable>
  );
}

/** Checkbox row. */
export function Checkbox({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: ReactNode }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: value }} onPress={() => onChange(!value)} style={s.checkRow}>
      <View style={[s.check, value && s.checkOn]}>{value && <Check size={14} color={color.white} strokeWidth={3} />}</View>
      {typeof label === "string" ? <T variant="small" tone={color.stone700} style={{ flex: 1 }}>{label}</T> : label}
    </Pressable>
  );
}

/* ------------------------------------------------------------------ Pills */

export function Pill({ children, tone = "stone", icon }: { children: ReactNode; tone?: Tone; icon?: (p: { color: string; size: number }) => ReactNode }) {
  const t = toneColors[tone];
  return (
    <View style={[s.pill, { backgroundColor: t.bg, borderColor: t.ring }]}>
      {icon?.({ color: t.fg, size: 13 })}
      {typeof children === "string" || typeof children === "number" ? <T variant="xs" weight="medium" tone={t.fg} numberOfLines={1}>{children}</T> : children}
    </View>
  );
}

const STATUS_TONE: Record<string, Tone> = {
  approved: "emerald", published: "emerald", live: "emerald", passed: "emerald", completed: "emerald", active: "emerald", current: "emerald",
  pending_review: "amber", in_review: "amber", beta: "amber", draft: "stone", open: "brand", dated: "amber", ironic: "brand",
  rejected: "rose", stale: "rose", archived: "stone", failed: "rose", coming_soon: "stone", deactivated: "rose", inactive: "stone",
  ai_draft: "brand", learner_suggestion: "amber",
};
export function StatusPill({ status }: { status: string }) {
  const tone = STATUS_TONE[status] ?? "stone";
  return (
    <Pill tone={tone}>
      <View style={s.pillInner}>
        <View style={[s.dot, { backgroundColor: toneColors[tone].dot }]} />
        <T variant="xs" weight="medium" tone={toneColors[tone].fg}>{status.replace(/_/g, " ")}</T>
      </View>
    </Pill>
  );
}

export function ScoreChip({ score }: { score: number }) {
  const tone: Tone = score >= 80 ? "emerald" : score >= 55 ? "amber" : "rose";
  const t = toneColors[tone];
  return (
    <View accessibilityLabel={`Natural-sounding score ${score}`} style={[s.pill, { backgroundColor: t.bg, borderColor: t.ring }]}>
      <MessageCircle size={12} color={t.fg} />
      <T variant="xs" weight="semibold" tone={t.fg}>{score}</T>
    </View>
  );
}

/* ------------------------------------------------------------------ Feedback */

function Shimmer({ style }: { style: StyleProp<ViewStyle> }) {
  const [v] = useState(() => new Animated.Value(0.5));
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(v, { toValue: 0.5, duration: 700, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [v]);
  return <Animated.View style={[s.skeleton, style, { opacity: v }]} />;
}

/** Skeleton placeholder rows while data loads. */
export function Loading({ rows = 3, label = "Loading" }: { rows?: number; label?: string }) {
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} style={{ gap: 12, paddingVertical: 8 }}>
      <Shimmer style={{ height: 30, width: 180 }} />
      {Array.from({ length: rows }, (_, i) => <Shimmer key={i} style={{ height: 80, opacity: 1 - i * 0.2 }} />)}
    </View>
  );
}

export function ErrorNote({ message, onRetry }: { message: string | null | undefined; onRetry?: () => void }) {
  if (!message) return null;
  return (
    <View accessibilityRole="alert" style={s.error}>
      <AlertCircle size={18} color={color.rose600} />
      <T variant="small" tone={color.rose900} style={{ flex: 1 }}>{message}</T>
      {onRetry && (
        <Pressable onPress={onRetry} hitSlop={8} style={s.retry} accessibilityRole="button" accessibilityLabel="Try again">
          <RotateCw size={14} color={color.rose700} />
          <T variant="xs" weight="semibold" tone={color.rose700}>Retry</T>
        </Pressable>
      )}
    </View>
  );
}

export function Empty({ title, children, icon }: { title: string; children?: ReactNode; icon?: ReactNode }) {
  return (
    <View style={s.empty}>
      <View style={s.emptyIcon}>{icon ?? <Inbox size={22} color={color.stone400} />}</View>
      <T weight="semibold" center>{title}</T>
      {typeof children === "string" ? <T variant="small" center>{children}</T> : children}
    </View>
  );
}

export function ProgressBar({ value, tone = "emerald", height = 10, style }: { value: number; tone?: "emerald" | "amber" | "brand"; height?: number; style?: StyleProp<ViewStyle> }) {
  const pct = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  const [anim] = useState(() => new Animated.Value(0));
  useEffect(() => { Animated.timing(anim, { toValue: pct, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [pct, anim]);
  const fill = tone === "brand" ? color.brand500 : tone === "amber" ? color.amber400 : color.emerald500;
  return (
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }} style={[s.bar, { height }, style]}>
      <Animated.View style={[s.barFill, { backgroundColor: fill, width: anim.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }]} />
    </View>
  );
}

/** Number that counts up to its value. */
export function CountUp({ value, variant = "h1", tone, suffix }: { value: number; variant?: "h1" | "h2" | "h3" | "display" | "title"; tone?: string; suffix?: string }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const start = from.current;
    const t0 = Date.now();
    const id = setInterval(() => {
      const k = Math.min(1, (Date.now() - t0) / 600);
      const eased = 1 - Math.pow(1 - k, 3);
      setShown(Math.round(start + (value - start) * eased));
      if (k >= 1) { clearInterval(id); from.current = value; }
    }, 16);
    return () => clearInterval(id);
  }, [value]);
  return <T variant={variant} tone={tone} style={{ fontVariant: ["tabular-nums"] }}>{shown.toLocaleString()}{suffix}</T>;
}

/* ------------------------------------------------------------------ Layout */

export function PageTitle({ title, subtitle, eyebrow, actions }: { title: string; subtitle?: string; eyebrow?: string; actions?: ReactNode }) {
  return (
    <View style={s.pageTitle}>
      <View style={{ flex: 1, gap: 4 }}>
        {eyebrow && <T variant="xs" weight="semibold" tone={color.brand600} style={s.eyebrow}>{eyebrow}</T>}
        <T variant="h1">{title}</T>
        {subtitle && <T variant="small">{subtitle}</T>}
      </View>
      {actions}
    </View>
  );
}

/** Screen body: safe-area aware scroll view with the app's page padding and pull-to-refresh. */
export function Screen({ children, scroll = true, refreshControl, style, contentStyle, edges = "top" }: {
  children: ReactNode; scroll?: boolean; refreshControl?: React.ReactElement<import("react-native").RefreshControlProps>; style?: StyleProp<ViewStyle>; contentStyle?: StyleProp<ViewStyle>; edges?: "top" | "none";
}) {
  const insets = useSafeAreaInsets();
  const pad = { paddingTop: edges === "top" ? insets.top + 12 : 16 };
  if (!scroll) return <View style={[s.screen, pad, style]}>{children}</View>;
  return (
    <ScrollView style={[s.screenBg, style]} contentContainerStyle={[s.screenContent, pad, contentStyle]} keyboardShouldPersistTaps="handled" refreshControl={refreshControl}>
      {children}
    </ScrollView>
  );
}

/** Segmented control. */
export function Tabs<V extends string>({ value, onChange, items, scrollable }: { value: V; onChange: (v: V) => void; items: { value: V; label: string; icon?: (p: { color: string; size: number }) => ReactNode }[]; scrollable?: boolean }) {
  const body = items.map((it) => {
    const on = it.value === value;
    return (
      <Pressable key={it.value} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onChange(it.value)}
        style={[s.tab, !scrollable && { flex: 1 }, on && s.tabOn]}>
        {it.icon?.({ color: on ? color.ink : color.stone500, size: 16 })}
        <T variant="small" weight={on ? "semibold" : "medium"} tone={on ? color.ink : color.stone500} numberOfLines={1}>{it.label}</T>
      </Pressable>
    );
  });
  if (scrollable) return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabs}>{body}</ScrollView>;
  return <View style={s.tabs}>{body}</View>;
}

/** Horizontal chip picker (the web app's Dial). */
export function Dial<V extends string>({ label, value, onChange, items }: { label: string; value: V; onChange: (v: V) => void; items: { value: V; label: string; sample?: string }[] }) {
  const picked = items.find((i) => i.value === value);
  return (
    <View style={{ gap: 8 }}>
      <T variant="label">{label}</T>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {items.map((it) => {
          const on = it.value === value;
          return (
            <Pressable key={it.value} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => onChange(it.value)} style={[s.chip, on && s.chipOn]}>
              <T variant="small" weight="medium" tone={on ? color.white : color.stone700}>{it.label}</T>
            </Pressable>
          );
        })}
      </ScrollView>
      {picked?.sample && <T variant="xs">e.g. “{picked.sample}”</T>}
    </View>
  );
}

export function IconTile({ children, tone = "brand", size = 40 }: { children: ReactNode; tone?: Tone; size?: number }) {
  return <View style={[s.iconTile, { width: size, height: size, backgroundColor: toneColors[tone].bg }]}>{children}</View>;
}

export function Divider() { return <View style={s.divider} />; }
export function Row({ children, gap = 8, style, wrap }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle>; wrap?: boolean }) {
  return <View style={[{ flexDirection: "row", alignItems: "center", gap }, wrap && { flexWrap: "wrap" }, style]}>{children}</View>;
}

/* ------------------------------------------------------------------ Sheet (modal) */

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <RNModal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Pressable style={s.backdrop} onPress={onClose} accessibilityLabel="Close" />
        <View style={[s.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={s.grabber} />
          <View style={s.sheetHead}>
            <T variant="title" style={{ flex: 1 }}>{title}</T>
            <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close" style={s.close}><X size={20} color={color.stone500} /></Pressable>
          </View>
          <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 8 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
        </View>
      </KeyboardAvoidingView>
    </RNModal>
  );
}

/* ------------------------------------------------------------------ Toast */

type ToastMsg = { id: number; kind: "success" | "error"; text: string };
const ToastCtx = createContext<{ show: (kind: ToastMsg["kind"], text: string) => void }>({ show: () => {} });
let globalShow: (kind: ToastMsg["kind"], text: string) => void = () => {};
export const toast = { success: (t: string) => globalShow("success", t), error: (t: string) => globalShow("error", t) };
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<ToastMsg | null>(null);
  const [y] = useState(() => new Animated.Value(-120));
  const insets = useSafeAreaInsets();
  const show = useCallback((kind: ToastMsg["kind"], text: string) => {
    const id = Date.now();
    setMsg({ id, kind, text });
    Animated.spring(y, { toValue: 0, useNativeDriver: true, bounciness: 6 }).start();
    setTimeout(() => {
      Animated.timing(y, { toValue: -120, duration: 200, useNativeDriver: true }).start(() => setMsg((m) => (m?.id === id ? null : m)));
    }, 2600);
  }, [y]);
  useEffect(() => { globalShow = show; }, [show]);
  return (
    <ToastCtx.Provider value={{ show }}>
      {children}
      {msg && (
        <Animated.View pointerEvents="none" accessibilityLiveRegion="polite" style={[s.toast, { top: insets.top + 8, transform: [{ translateY: y }] }]}>
          {msg.kind === "success" ? <CheckCircle2 size={18} color={color.emerald300} /> : <AlertCircle size={18} color={color.rose400} />}
          <T variant="small" weight="medium" tone={color.white} style={{ flex: 1 }}>{msg.text}</T>
        </Animated.View>
      )}
    </ToastCtx.Provider>
  );
}

/* ------------------------------------------------------------------ styles */

const s = StyleSheet.create({
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: radius.md, borderWidth: 1 },
  full: { alignSelf: "stretch" },
  disabled: { opacity: 0.5 },
  pressed: { transform: [{ scale: 0.98 }] },
  card: { backgroundColor: color.white, borderRadius: radius.lg, borderWidth: 1, borderColor: "rgba(231,229,228,0.8)", ...shadow.soft },
  cardPad: { padding: 20 },
  cardPressed: { backgroundColor: color.stone50, transform: [{ scale: 0.99 }] },
  field: { gap: 6 },
  input: {
    minHeight: 46, borderWidth: 1, borderColor: color.stone200, backgroundColor: color.white, borderRadius: radius.md,
    paddingHorizontal: 14, paddingVertical: 10, fontSize: 16, fontFamily: font.sans, color: color.ink,
  },
  textarea: { minHeight: 100, paddingTop: 12 },
  inputFocus: { borderColor: color.brand500, ...Platform.select({ web: { outlineStyle: "none" } as object, default: {} }) },
  inputOff: { backgroundColor: color.stone50, opacity: 0.7 },
  select: { flexDirection: "row", alignItems: "center", gap: 8 },
  option: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 50, paddingHorizontal: 14, borderRadius: radius.md },
  optionOn: { backgroundColor: color.brand50 },
  toggleRow: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 48 },
  track: { width: 48, height: 28, borderRadius: 14, backgroundColor: color.stone300, padding: 4 },
  trackOn: { backgroundColor: color.brand600 },
  knob: { width: 20, height: 20, borderRadius: 10, backgroundColor: color.white, ...shadow.soft },
  knobOn: { transform: [{ translateX: 20 }] },
  checkRow: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 },
  check: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: color.stone300, alignItems: "center", justifyContent: "center", backgroundColor: color.white },
  checkOn: { backgroundColor: color.brand600, borderColor: color.brand600 },
  pill: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 3, borderWidth: 1, alignSelf: "flex-start" },
  pillInner: { flexDirection: "row", alignItems: "center", gap: 5 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  skeleton: { backgroundColor: "#ececf0", borderRadius: radius.md },
  error: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: radius.md, borderWidth: 1, borderColor: color.rose200, backgroundColor: color.rose50, paddingHorizontal: 14, paddingVertical: 12 },
  retry: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4 },
  empty: { alignItems: "center", gap: 8, borderRadius: radius.lg, borderWidth: 1, borderStyle: "dashed", borderColor: color.stone300, backgroundColor: "rgba(255,255,255,0.6)", padding: 28 },
  emptyIcon: { width: 48, height: 48, borderRadius: radius.lg, backgroundColor: color.stone100, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  bar: { flex: 1, borderRadius: radius.full, backgroundColor: color.stone200, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: radius.full },
  pageTitle: { flexDirection: "row", alignItems: "flex-end", gap: 12 },
  eyebrow: { textTransform: "uppercase", letterSpacing: 0.6 },
  screen: { flex: 1, backgroundColor: color.paper, paddingHorizontal: 16 },
  screenBg: { flex: 1, backgroundColor: color.paper },
  screenContent: { paddingHorizontal: 16, paddingBottom: 40, gap: 20 },
  tabs: { flexDirection: "row", gap: 4, padding: 4, borderRadius: radius.md, backgroundColor: color.stone100 },
  tab: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, minHeight: 38, paddingHorizontal: 12, borderRadius: 9 },
  tabOn: { backgroundColor: color.white, ...shadow.soft },
  chip: { borderRadius: radius.full, paddingHorizontal: 14, minHeight: 38, justifyContent: "center", backgroundColor: color.white, borderWidth: 1, borderColor: color.stone200 },
  chipOn: { backgroundColor: color.ink, borderColor: color.ink },
  iconTile: { borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  divider: { height: 1, backgroundColor: color.stone100 },
  backdrop: { flex: 1, backgroundColor: "rgba(12,10,9,0.35)" },
  sheet: { maxHeight: "88%", backgroundColor: color.white, borderTopLeftRadius: radius.xxl, borderTopRightRadius: radius.xxl, paddingHorizontal: 16, ...shadow.pop },
  grabber: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: color.stone200, marginTop: 10 },
  sheetHead: { flexDirection: "row", alignItems: "center", paddingVertical: 12 },
  close: { width: 36, height: 36, alignItems: "center", justifyContent: "center", borderRadius: radius.sm },
  toast: { position: "absolute", left: 16, right: 16, flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: color.ink, borderRadius: radius.lg, paddingHorizontal: 16, paddingVertical: 14, ...shadow.pop },
});
