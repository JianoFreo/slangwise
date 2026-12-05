import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { api, errMsg } from "../lib/axios";
import { homeFor, saveSession } from "../lib/session";
import type { AuthResponse } from "../interface";
import { Eye, EyeOff } from "lucide-react";
import { Button, cx, ErrorNote, Field, Input } from "../components/ui";
import Mascot, { Logo } from "../components/Mascot";

export default function AuthPage({ mode }: { mode: "login" | "signup" }) {
  const nav = useNavigate();
  const [form, setForm] = useState({ username: "", email: "", password: "", display_name: "" });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const pw = form.password;
  const strength = [pw.length >= 8, /[A-Z]/.test(pw) && /[a-z]/.test(pw), /\d/.test(pw), /[^A-Za-z0-9]/.test(pw) || pw.length >= 14].filter(Boolean).length;
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const body = mode === "login"
        ? { username: form.username, password: form.password }
        : { username: form.username, email: form.email, password: form.password, display_name: form.display_name || undefined };
      const { data } = await api.post<AuthResponse>(`/api/auth/${mode}`, body);
      saveSession(data.token, data.user, data.role);
      nav(homeFor(data.role), { replace: true });
    } catch (err) {
      setError(errMsg(err));
      setShakeKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_minmax(0,40rem)]">
      <div className="flex flex-col px-4 py-6 sm:px-8">
        <Link to="/" className="self-start rounded-lg"><Logo small /></Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="animate-fade-up font-display text-3xl font-bold">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
          <p className="mt-2 animate-fade-up text-stone-500">{mode === "login" ? "Log in to keep your streak going." : "Free forever. Your first lesson takes 5 minutes."}</p>
          <form key={shakeKey} onSubmit={submit} className={cx("mt-8 space-y-4", shakeKey > 0 && "animate-shake")} noValidate={false}>
            <Field label={mode === "login" ? "Username or email" : "Username"}>
              <Input autoComplete="username" autoFocus required value={form.username} onChange={set("username")} />
            </Field>
            {mode === "signup" && (
              <>
                <Field label="Email"><Input type="email" autoComplete="email" required value={form.email} onChange={set("email")} /></Field>
                <Field label="Display name" hint="Shown on your certificates"><Input value={form.display_name} onChange={set("display_name")} /></Field>
              </>
            )}
            <Field label="Password" hint={mode === "signup" ? "At least 8 characters" : undefined}>
              <div className="relative">
                <Input type={showPw ? "text" : "password"} className="pr-11" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={mode === "signup" ? 8 : 1} value={form.password} onChange={set("password")} />
                <button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? "Hide password" : "Show password"} className="absolute inset-y-0 right-1 my-auto grid size-9 place-items-center rounded-lg text-stone-400 hover:text-ink">
                  {showPw ? <EyeOff className="size-[18px]" aria-hidden /> : <Eye className="size-[18px]" aria-hidden />}
                </button>
              </div>
              {mode === "signup" && form.password && (
                <span className="mt-2 flex gap-1" aria-hidden>
                  {[0, 1, 2, 3].map((i) => <span key={i} className={cx("h-1 flex-1 rounded-full transition-colors", i < strength ? (strength >= 3 ? "bg-emerald-500" : strength === 2 ? "bg-amber-400" : "bg-rose-400") : "bg-stone-200")} />)}
                </span>
              )}
            </Field>
            <ErrorNote message={error} />
            <Button type="submit" size="lg" className="w-full" loading={loading}>{mode === "login" ? "Log in" : "Create account"}</Button>
          </form>
          <p className="mt-6 text-center text-sm text-stone-500">
            {mode === "login" ? <>No account yet? <Link className="font-semibold text-brand-700 hover:underline" to="/signup">Sign up</Link></>
              : <>Already have an account? <Link className="font-semibold text-brand-700 hover:underline" to="/login">Log in</Link></>}
          </p>
        </div>
      </div>
      <aside className="relative hidden overflow-hidden bg-ink lg:flex lg:items-center lg:justify-center lg:p-10">
        <div aria-hidden className="absolute -top-32 -right-32 size-[28rem] rounded-full bg-brand-600/40 blur-3xl" />
        <div aria-hidden className="absolute -bottom-40 -left-20 size-96 rounded-full bg-brand-400/20 blur-3xl" />
        <div className="relative w-full max-w-md">
          <p className="font-display text-3xl leading-tight font-bold text-white">Learn the Filipino people actually speak.</p>
          <p className="mt-2 text-white/60">Practice real conversations and get feedback on every reply.</p>

          <div className="mt-8 animate-fade-up rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10 backdrop-blur [animation-delay:150ms]">
            <div className="flex items-center gap-3 border-b border-white/10 pb-3">
              <Mascot size={36} mood={mode === "signup" ? "happy" : "chill"} track={false} />
              <div className="flex-1"><p className="text-sm font-semibold text-white">Tita Baby</p><p className="text-xs text-white/50">Family reunion</p></div>
              <span className="size-2 rounded-full bg-emerald-400" aria-hidden />
            </div>
            <div className="space-y-2.5 pt-4 text-sm">
              <p className="w-fit max-w-[80%] animate-fade-up rounded-2xl rounded-bl-md bg-white/10 px-3.5 py-2 text-white [animation-delay:300ms]">Uy! Kumusta ka na? Kumain ka na ba?</p>
              <div className="ml-auto flex w-fit max-w-[80%] animate-fade-up flex-col items-end gap-1.5 [animation-delay:500ms]">
                <p className="rounded-2xl rounded-br-md bg-brand-600 px-3.5 py-2 text-white">Okay lang po, Tita! Kain tayo?</p>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2 py-0.5 text-xs font-medium text-emerald-300 ring-1 ring-emerald-400/30">Sounds natural · 92</span>
              </div>
              <p className="w-fit max-w-[80%] animate-fade-up rounded-2xl rounded-bl-md bg-white/10 px-3.5 py-2 text-white [animation-delay:700ms]">Ay, ang galang! Tara, upo ka dito.</p>
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-3 gap-3 text-white">
            {[["5 min", "per lesson"], ["Real", "conversations"], ["Free", "to start"]].map(([v, l]) => (
              <div key={l} className="rounded-xl bg-white/[0.04] px-3 py-3 ring-1 ring-white/10">
                <dt className="sr-only">{l}</dt>
                <dd className="font-display text-lg font-bold">{v}</dd>
                <dd className="text-xs text-white/50">{l}</dd>
              </div>
            ))}
          </dl>
        </div>
      </aside>
    </div>
  );
}
