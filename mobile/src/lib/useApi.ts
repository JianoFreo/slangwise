import { useCallback, useEffect, useState } from "react";
import { api, errMsg } from "@/lib/axios";

/** GET with loading/error state and a reload(). Pass null to skip. Port of frontend/src/lib/useApi.ts. */
export function useApi<T>(url: string | null, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!!url);
  const [refreshing, setRefreshing] = useState(false);

  const fetchIt = useCallback(async (mode: "load" | "refresh") => {
    if (!url) return;
    if (mode === "load") setLoading(true); else setRefreshing(true);
    setError(null);
    try {
      const r = await api.get<T>(url);
      setData(r.data);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, ...deps]);

  useEffect(() => { fetchIt("load"); }, [fetchIt]);
  const reload = useCallback(() => fetchIt("load"), [fetchIt]);
  /** Pull-to-refresh: keeps the current data on screen while it reloads. */
  const refresh = useCallback(() => fetchIt("refresh"), [fetchIt]);
  return { data, error, loading, refreshing, reload, refresh, setData };
}
