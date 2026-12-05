import { useSearchParams } from "react-router";

/** ?page= routing used by every role shell. Extra params (e.g. &id=) are kept in the URL. */
export function usePage<T extends string>(fallback: T) {
  const [params, setParams] = useSearchParams();
  const page = (params.get("page") as T) || fallback;
  const go = (next: T, extra: Record<string, string> = {}) => setParams({ page: next, ...extra });
  return { page, go, params };
}
