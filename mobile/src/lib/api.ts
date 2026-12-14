import { API_BASE } from "./config";

/** Error thrown for any non-2xx response, carrying the parsed JSON body like an AxiosError's response.data. */
export class ApiError extends Error {
  constructor(public status: number, public data: unknown) {
    super(`HTTP ${status}`);
  }
}

// The session module registers these so this file has no import cycle with it.
let tokenGetter: () => string | null = () => null;
let onUnauthorized: () => void = () => {};
export function configureApi(opts: { getToken: () => string | null; onUnauthorized: () => void }) {
  tokenGetter = opts.getToken;
  onUnauthorized = opts.onUnauthorized;
}

type Query = Record<string, string | number | undefined | null>;
interface Options { params?: Query; signal?: AbortSignal }

function url(path: string, params?: Query) {
  const u = `${API_BASE}${path}`;
  if (!params) return u;
  const q = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "").map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`).join("&");
  return q ? `${u}${u.includes("?") ? "&" : "?"}${q}` : u;
}

async function request<T>(method: string, path: string, body?: unknown, opts: Options & { raw?: boolean } = {}): Promise<{ data: T }> {
  const headers: Record<string, string> = { Accept: "application/json" };
  const token = tokenGetter();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let res: Response;
  try {
    res = await fetch(url(path, opts.params), { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: opts.signal });
  } catch {
    throw new ApiError(0, { message: `Can't reach the Slangwise server (${API_BASE}). Is the backend running, and is your phone on the same Wi-Fi?` });
  }

  if (opts.raw && res.ok) return { data: (await res.text()) as T };
  const text = await res.text();
  let data: unknown = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }

  if (!res.ok) {
    if (res.status === 401 && !path.includes("/auth/login")) onUnauthorized();
    throw new ApiError(res.status, data);
  }
  return { data: data as T };
}

export const api = {
  get: <T = unknown>(path: string, opts?: Options) => request<T>("GET", path, undefined, opts),
  /** GET that returns the body as text (CSV/JSONL exports). */
  getText: (path: string, opts?: Options) => request<string>("GET", path, undefined, { ...opts, raw: true }),
  post: <T = unknown>(path: string, body?: unknown, opts?: Options) => request<T>("POST", path, body ?? {}, opts),
  patch: <T = unknown>(path: string, body?: unknown, opts?: Options) => request<T>("PATCH", path, body ?? {}, opts),
  put: <T = unknown>(path: string, body?: unknown, opts?: Options) => request<T>("PUT", path, body ?? {}, opts),
  delete: <T = unknown>(path: string, opts?: Options) => request<T>("DELETE", path, undefined, opts),
};

/** Same message rules as the web app's errMsg (frontend/src/lib/axios.ts). */
export function errMsg(e: unknown, fallback = "May nangyaring mali. Try ulit?"): string {
  if (e instanceof ApiError) {
    const d = e.data as { message?: string; issues?: { path: string; message: string }[] } | null;
    if (d?.issues?.length) return `${d.message ?? "Invalid"}: ${d.issues.map((i) => `${i.path} ${i.message}`).join(", ")}`;
    if (d?.message) return d.message;
  }
  return fallback;
}
