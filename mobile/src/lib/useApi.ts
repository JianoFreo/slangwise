import { useCallback, useEffect, useState } from "react";
import { api, errMsg } from "@/lib/axios";

/**
 * GET with loading/error state and a reload(). Pass null to skip. Port of frontend/src/lib/useApi.ts.
 * `loading` is derived from which request last finished, so a new url shows the loader again
 * and a late reply for an old url is ignored.
 */
export function useApi<T>(url: string | null, deps: unknown[] = []) {
  const key = `${url}|${JSON.stringify(deps)}`;
  const [data, setData] = useState<T | null>(null);
  const [failure, setFailure] = useState<{ key: string; message: string } | null>(null);
  const [doneKey, setDoneKey] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  const [reloading, setReloading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!url) return;
    let live = true;
    api.get<T>(url)
      .then((r) => { if (live) { setData(r.data); setFailure(null); } })
      .catch((e) => { if (live) setFailure({ key, message: errMsg(e) }); })
      .finally(() => { if (live) { setDoneKey(key); setReloading(false); setRefreshing(false); } });
    return () => { live = false; };
  }, [url, key, nonce]);

  /** Refetch and show the loader. */
  const reload = useCallback(() => { setReloading(true); setNonce((n) => n + 1); }, []);
  /** Pull-to-refresh: keeps the current data on screen while it reloads. */
  const refresh = useCallback(() => { setRefreshing(true); setNonce((n) => n + 1); }, []);

  const loading = !!url && (doneKey !== key || reloading);
  const error = failure?.key === key ? failure.message : null;
  return { data, error, loading, refreshing, reload, refresh, setData };
}
