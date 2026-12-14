import axios, { AxiosError } from "axios";
import { API_BASE } from "./config";

/** Same client as the web app (frontend/src/lib/axios.ts): every request carries the JWT. */
export const api = axios.create({ baseURL: API_BASE, timeout: 60_000 });

// The token lives in memory (loaded from the keychain by SessionProvider), the native stand-in for sessionStorage.
let token: string | null = null;
let onUnauthorized: () => void = () => {};
export const setAuthToken = (t: string | null) => { token = t; };
export const setOnUnauthorized = (fn: () => void) => { onUnauthorized = fn; };

api.interceptors.request.use((cfg) => {
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});
api.interceptors.response.use(
  (r) => r,
  (err: AxiosError) => {
    const url = err.config?.url ?? "";
    if (err.response?.status === 401 && !url.includes("/auth/login")) onUnauthorized();
    return Promise.reject(err);
  },
);

export function errMsg(e: unknown, fallback = "May nangyaring mali. Try ulit?"): string {
  if (e instanceof AxiosError) {
    const d = e.response?.data as { message?: string; issues?: { path: string; message: string }[] } | undefined;
    if (d?.issues?.length) return `${d.message ?? "Invalid"}: ${d.issues.map((i) => `${i.path} ${i.message}`).join(", ")}`;
    if (d?.message) return d.message;
    if (!e.response) return `Can't reach the Slangwise server (${API_BASE}). Is the backend running, and is your phone on the same Wi-Fi?`;
  }
  return fallback;
}
