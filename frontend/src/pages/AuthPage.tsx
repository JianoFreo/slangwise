import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { api, errMsg } from "../lib/axios";
import { appPath, homeFor, saveSession } from "../lib/session";
import type { AuthResponse, Language } from "../interface";
import { useApi } from "../lib/useApi";
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff } from "lucide-react";
import { Button, cx, ErrorNote, Field, Input, Loading } from "../components/ui";
import Mascot, { Logo } from "../components/Mascot";
import GoogleButton, { GOOGLE_CLIENT_ID } from "../components/GoogleButton";

export default function AuthPage({ mode }: { mode: "login" | "signup" }) {
  const nav = useNavigate();
  const [form, setForm] = useState({ username: "", email: "", password: "", display_name: "" });
  // sign-up asks what you're learning first, then the account details
  const [lang, setLang] = useState<string | null>(null);
  const [step, setStep] = useState<"language" | "account">("language");
  const langs = useApi<{ languages: Language[] }>(mode === "signup" ? "/api/public/languages" : null);
  const langName = langs.data?.languages.find((l) => l.language_code === lang)?.name;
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
        : { username: form.username, email: form.email, password: form.password, display_name: form.display_name || undefined, learning_language: lang };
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

  async function google(credential: string) {
    setError(null);
    setLoading(true);
    try {
      // on sign-up the language picked in step 1 goes along; a new account from the login page picks it in onboarding
      const { data } = await api.post<AuthResponse>("/api/auth/google", { credential, learning_language: mode === "signup" ? lang ?? undefined : undefined });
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
          {mode === "signup" && step === "language" ? (
            <div key="language">
              <p className="animate-fade-up text-sm font-medium text-stone-500">Step 1 of 2</p>
              <h1 className="mt-1 animate-fade-up font-display text-3xl font-bold">What language are you learning?</h1>
              <p className="mt-2 animate-fade-up text-stone-500">You can change this later on your profile.</p>
              <div className="mt-8 space-y-3" role="radiogroup" aria-label="Language to learn">
                {langs.loading && <Loading rows={2} />}
                <ErrorNote message={langs.error} onRetry={langs.reload} />
                {(langs.data?.languages ?? []).map((l) => {
                  const soon = l.status === "coming_soon";
                  const on = lang === l.language_code;
                  return (
                    <button key={l.language_code} type="button" role="radio" aria-checked={on} disabled={soon} onClick={() => setLang(l.language_code)}
                      className={cx("flex w-full items-center gap-3 rounded-2xl border bg-white p-4 text-left transition duration-200 active:scale-[0.98]",
                        on ? "border-brand-500 ring-4 ring-brand-500/15" : "border-stone-200 hover:border-stone-300 hover:shadow-lift",
                        soon && "cursor-not-allowed opacity-50 hover:shadow-none active:scale-100")}>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{l.name}{soon && <span className="ml-2 text-xs font-medium text-stone-500">coming soon</span>}</span>
                        {l.region && <span className="block text-sm text-stone-500">{l.region}</span>}
                      </span>
                      <span aria-hidden className={cx("grid size-6 shrink-0 place-items-center rounded-full border transition", on ? "border-brand-600 bg-brand-600 text-white" : "border-stone-300")}>
                        {on && <Check className="size-4" />}
                      </span>
                    </button>
                  );
                })}
              </div>
              <Button size="lg" className="mt-6 w-full" disabled={!lang} onClick={() => setStep("account")}>Continue<ArrowRight aria-hidden /></Button>
            </div>
          ) : (<>
          {mode === "signup" && (
            <button type="button" onClick={() => setStep("language")} className="mb-6 inline-flex w-fit items-center gap-1.5 rounded-lg text-sm font-medium text-stone-500 hover:text-ink">
              <ArrowLeft className="size-4" aria-hidden />Learning {langName ?? "a language"} · change
            </button>
          )}
          {mode === "signup" && <p className="animate-fade-up text-sm font-medium text-stone-500">Step 2 of 2</p>}
          <h1 className="animate-fade-up font-display text-3xl font-bold">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
          <p className="mt-2 animate-fade-up text-stone-500">{mode === "login" ? "Log in to keep your streak going." : "Free forever. Your first lesson takes 5 minutes."}</p>
          {GOOGLE_CLIENT_ID && (
            <div className="mt-8 animate-fade-up">
              <GoogleButton text={mode === "login" ? "signin_with" : "signup_with"} onCredential={google} onError={setError} />
              <div className="mt-6 flex items-center gap-3 text-xs font-medium text-stone-400" role="separator">
                <span className="h-px flex-1 bg-stone-200" />{mode === "login" ? "or log in with your username" : "or sign up with email"}<span className="h-px flex-1 bg-stone-200" />
              </div>
            </div>
          )}
          <form key={shakeKey} onSubmit={submit} className={cx(GOOGLE_CLIENT_ID ? "mt-6 space-y-4" : "mt-8 space-y-4", shakeKey > 0 && "animate-shake")} noValidate={false}>
            <Field label={mode === "login" ? "Username or email" : "Username"}>
              <Input autoComplete="username" autoFocus={!GOOGLE_CLIENT_ID} required value={form.username} onChange={set("username")} />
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
          </>)}
          <p className="mt-6 text-center text-sm text-stone-500">
            {mode === "login" ? <>No account yet? <Link className="font-semibold text-brand-700 hover:underline" to="/signup">Sign up</Link></>
              : <>Already have an account? <Link className="font-semibold text-brand-700 hover:underline" to="/login">Log in</Link></>}
          </p>
          {mode === "signup" && <p className="mt-3 text-center text-xs text-stone-400">By signing up you agree to our <a className="underline hover:text-ink" href={appPath("/privacy.html")}>Privacy Policy</a>.</p>}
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
