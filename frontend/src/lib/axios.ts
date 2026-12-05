import axios, { AxiosError } from "axios";
import { appPath } from "./session";

export const api = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL ?? "" }); // "" = same origin

api.interceptors.request.use((cfg) => {
  const t = sessionStorage.getItem("token");
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});
api.interceptors.response.use(
  (r) => r,
  (err: AxiosError) => {
    const url = err.config?.url ?? "";
    if (err.response?.status === 401 && !url.includes("/auth/login")) {
      sessionStorage.clear();
      window.location.assign(appPath("/login"));
    }
    return Promise.reject(err);
  },
);

export function errMsg(e: unknown, fallback = "May nangyaring mali. Try ulit?"): string {
  if (e instanceof AxiosError) {
    const d = e.response?.data as { message?: string; issues?: { path: string; message: string }[] } | undefined;
    if (d?.issues?.length) return `${d.message ?? "Invalid"}: ${d.issues.map((i) => `${i.path} ${i.message}`).join(", ")}`;
    if (d?.message) return d.message;
  }
  return fallback;
}
