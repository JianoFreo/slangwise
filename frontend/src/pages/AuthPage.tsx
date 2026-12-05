import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { api, errMsg } from "../lib/axios";
import { homeFor, saveSession } from "../lib/session";
import type { AuthResponse } from "../interface";
import { Button, Card, ErrorNote, Field, Input } from "../components/ui";
import Mascot, { Logo } from "../components/Mascot";

export default function AuthPage({ mode }: { mode: "login" | "signup" }) {
  const nav = useNavigate();
  const [form, setForm] = useState({ username: "", email: "", password: "", display_name: "" });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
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
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen">
      <div className="jeep-stripe" />
      <div className="mx-auto flex max-w-md flex-col items-center px-4 py-10">
        <Link to="/" className="mb-6"><Logo /></Link>
        <Card className="w-full">
          <div className="mb-4 flex items-center gap-3">
            <Mascot size={56} mood={mode === "signup" ? "happy" : "chill"} />
            <div>
              <h1 className="font-display text-2xl font-extrabold">{mode === "login" ? "Welcome back!" : "Tara, simulan na natin!"}</h1>
              <p className="text-sm text-stone-600">{mode === "login" ? "Login para tuloy-tuloy ang streak mo." : "Free account. Filipino the way we actually talk."}</p>
            </div>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <Field label={mode === "login" ? "Username or email" : "Username"}>
              <Input autoComplete="username" required value={form.username} onChange={set("username")} />
            </Field>
            {mode === "signup" && (
              <>
                <Field label="Email"><Input type="email" autoComplete="email" required value={form.email} onChange={set("email")} /></Field>
                <Field label="Display name" hint="Shown on your certificates"><Input value={form.display_name} onChange={set("display_name")} /></Field>
              </>
            )}
            <Field label="Password" hint={mode === "signup" ? "At least 8 characters" : undefined}>
              <Input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={mode === "signup" ? 8 : 1} value={form.password} onChange={set("password")} />
            </Field>
            <ErrorNote message={error} />
            <Button type="submit" size="lg" className="w-full" loading={loading}>{mode === "login" ? "Login" : "Create account"}</Button>
          </form>
          <p className="mt-4 text-center text-sm text-stone-600">
            {mode === "login" ? <>Wala pang account? <Link className="font-bold text-jeep-600 underline" to="/signup">Sign up</Link></>
              : <>May account na? <Link className="font-bold text-jeep-600 underline" to="/login">Login</Link></>}
          </p>
        </Card>
      </div>
    </div>
  );
}
