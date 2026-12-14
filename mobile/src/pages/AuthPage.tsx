import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff } from "lucide-react-native";
import type { AuthResponse, Language } from "@/interface";
import { api, errMsg } from "@/lib/axios";
import { WEB_BASE } from "@/lib/config";
import { homeFor, useSession } from "@/lib/session";
import { useApi } from "@/lib/useApi";
import { Logo } from "@/components/Mascot";
import { Button, ErrorNote, Field, Input, Loading, T } from "@/components/ui";
import { color, radius } from "@/theme/tokens";

/** Log in or sign up (two steps: language, then account). Port of frontend/src/pages/AuthPage.tsx. */
export default function AuthPage({ mode }: { mode: "login" | "signup" }) {
  const insets = useSafeAreaInsets();
  const { saveSession } = useSession();
  const [form, setForm] = useState({ username: "", email: "", password: "", display_name: "" });
  const [lang, setLang] = useState<string | null>(null);
  const [step, setStep] = useState<"language" | "account">("language");
  const langs = useApi<{ languages: Language[] }>(mode === "signup" ? "/api/public/languages" : null);
  const langName = langs.data?.languages.find((l) => l.language_code === lang)?.name;
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const pw = form.password;
  const strength = [pw.length >= 8, /[A-Z]/.test(pw) && /[a-z]/.test(pw), /\d/.test(pw), /[^A-Za-z0-9]/.test(pw) || pw.length >= 14].filter(Boolean).length;
  const set = (k: keyof typeof form) => (v: string) => setForm({ ...form, [k]: v });

  async function submit() {
    setError(null);
    setLoading(true);
    try {
      const body = mode === "login"
        ? { username: form.username.trim(), password: form.password }
        : { username: form.username.trim(), email: form.email.trim(), password: form.password, display_name: form.display_name || undefined, learning_language: lang };
      const { data } = await api.post<AuthResponse>(`/api/auth/${mode}`, body);
      await saveSession(data.token, data.user, data.role);
      router.replace(homeFor(data.role));
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setLoading(false);
    }
  }

  const languageStep = mode === "signup" && step === "language";
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: color.paper }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={[s.content, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
        <Pressable accessibilityRole="link" accessibilityLabel="Slangwise home" onPress={() => router.replace("/welcome")} style={{ alignSelf: "flex-start" }}><Logo small /></Pressable>

        {languageStep ? (
          <View style={{ gap: 16, marginTop: 24 }}>
            <View style={{ gap: 4 }}>
              <T variant="small" weight="medium">Step 1 of 2</T>
              <T variant="h1">What language are you learning?</T>
              <T variant="small">You can change this later on your profile.</T>
            </View>
            <View accessibilityRole="radiogroup" accessibilityLabel="Language to learn" style={{ gap: 12 }}>
              {langs.loading && <Loading rows={2} />}
              <ErrorNote message={langs.error} onRetry={langs.reload} />
              {(langs.data?.languages ?? []).map((l) => {
                const soon = l.status === "coming_soon";
                const on = lang === l.language_code;
                return (
                  <Pressable key={l.language_code} accessibilityRole="radio" accessibilityState={{ checked: on, disabled: soon }} disabled={soon} onPress={() => setLang(l.language_code)}
                    style={[s.choice, on && s.choiceOn, soon && { opacity: 0.5 }]}>
                    <View style={{ flex: 1 }}>
                      <T weight="semibold">{l.name}{soon ? <T variant="xs" weight="medium">  coming soon</T> : null}</T>
                      {!!l.region && <T variant="small">{l.region}</T>}
                    </View>
                    <View style={[s.radio, on && s.radioOn]}>{on && <Check size={16} color={color.white} />}</View>
                  </Pressable>
                );
              })}
            </View>
            <Button size="lg" disabled={!lang} iconRight={(p) => <ArrowRight {...p} />} onPress={() => setStep("account")}>Continue</Button>
          </View>
        ) : (
          <View style={{ gap: 16, marginTop: 24 }}>
            {mode === "signup" && (
              <Pressable accessibilityRole="button" onPress={() => setStep("language")} style={s.back}>
                <ArrowLeft size={16} color={color.stone500} /><T variant="small" weight="medium">Learning {langName ?? "a language"} · change</T>
              </Pressable>
            )}
            <View style={{ gap: 4 }}>
              {mode === "signup" && <T variant="small" weight="medium">Step 2 of 2</T>}
              <T variant="h1">{mode === "login" ? "Welcome back" : "Create your account"}</T>
              <T variant="small">{mode === "login" ? "Log in to keep your streak going." : "Free forever. Your first lesson takes 5 minutes."}</T>
            </View>
            <Field label={mode === "login" ? "Username or email" : "Username"}>
              <Input autoComplete="username" textContentType="username" autoCapitalize="none" autoCorrect={false} value={form.username} onChangeText={set("username")} returnKeyType="next" />
            </Field>
            {mode === "signup" && (
              <>
                <Field label="Email"><Input keyboardType="email-address" autoComplete="email" textContentType="emailAddress" autoCapitalize="none" autoCorrect={false} value={form.email} onChangeText={set("email")} /></Field>
                <Field label="Display name" hint="Shown on your certificates"><Input value={form.display_name} onChangeText={set("display_name")} autoComplete="name" /></Field>
              </>
            )}
            <Field label="Password" hint={mode === "signup" ? "At least 8 characters" : undefined}>
              <View>
                <Input secureTextEntry={!showPw} autoCapitalize="none" autoCorrect={false} style={{ paddingRight: 48 }}
                  autoComplete={mode === "login" ? "current-password" : "new-password"} textContentType={mode === "login" ? "password" : "newPassword"}
                  value={form.password} onChangeText={set("password")} onSubmitEditing={submit} returnKeyType="go" />
                <Pressable onPress={() => setShowPw((v) => !v)} accessibilityRole="button" accessibilityLabel={showPw ? "Hide password" : "Show password"} style={s.eye} hitSlop={6}>
                  {showPw ? <EyeOff size={18} color={color.stone400} /> : <Eye size={18} color={color.stone400} />}
                </Pressable>
              </View>
              {mode === "signup" && !!form.password && (
                <View style={{ flexDirection: "row", gap: 4, marginTop: 4 }} accessibilityElementsHidden>
                  {[0, 1, 2, 3].map((i) => (
                    <View key={i} style={[s.strength, i < strength && { backgroundColor: strength >= 3 ? color.emerald500 : strength === 2 ? color.amber400 : color.rose400 }]} />
                  ))}
                </View>
              )}
            </Field>
            <ErrorNote message={error} />
            <Button size="lg" loading={loading} disabled={!form.username.trim() || !form.password || (mode === "signup" && (!form.email.trim() || form.password.length < 8))} onPress={submit}>
              {mode === "login" ? "Log in" : "Create account"}
            </Button>
          </View>
        )}

        <View style={{ alignItems: "center", gap: 10, marginTop: 8 }}>
          <T variant="small" center>
            {mode === "login" ? "No account yet? " : "Already have an account? "}
            <T variant="small" weight="semibold" tone={color.brand700} onPress={() => router.replace(mode === "login" ? "/signup" : "/login")} accessibilityRole="link">
              {mode === "login" ? "Sign up" : "Log in"}
            </T>
          </T>
          {mode === "signup" && (
            <T variant="xs" center>
              By signing up you agree to our{" "}
              <T variant="xs" style={{ textDecorationLine: "underline" }} accessibilityRole="link" onPress={() => WebBrowser.openBrowserAsync(`${WEB_BASE}/privacy.html`)}>Privacy Policy</T>.
            </T>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  content: { paddingHorizontal: 20, gap: 8, flexGrow: 1 },
  choice: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 64, borderRadius: radius.lg, borderWidth: 1, borderColor: color.stone200, backgroundColor: color.white, padding: 16 },
  choiceOn: { borderColor: color.brand500, borderWidth: 2, backgroundColor: color.brand50 },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: color.stone300, alignItems: "center", justifyContent: "center" },
  radioOn: { backgroundColor: color.brand600, borderColor: color.brand600 },
  back: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", minHeight: 36 },
  eye: { position: "absolute", right: 4, top: 0, bottom: 0, width: 40, alignItems: "center", justifyContent: "center" },
  strength: { flex: 1, height: 4, borderRadius: 2, backgroundColor: color.stone200 },
});
