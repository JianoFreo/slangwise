import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { router } from "expo-router";
import type { Role, SafeUser } from "@/interface";
import { setAuthToken, setOnUnauthorized } from "./axios";
import { storage } from "./storage";

const K = { token: "token", role: "role", user: "user" } as const;

/** Each role's own area (same as the web homeFor). Contributors and admins can also open the learner area. */
export const homeFor = (role: Role) => (role === "admin" ? "/admin" : role === "contributor" ? "/contribute" : "/learn") as "/admin" | "/contribute" | "/learn";

interface Session {
  ready: boolean;
  token: string | null;
  role: Role | null;
  user: SafeUser | null;
  saveSession: (token: string, user: SafeUser, role: Role) => Promise<void>;
  updateStoredUser: (patch: Partial<SafeUser>) => void;
  logout: () => Promise<void>;
}
const Ctx = createContext<Session>(null!);
export const useSession = () => useContext(Ctx);

/**
 * Port of frontend/src/lib/session.ts. The web app keeps token/role/user in sessionStorage;
 * here they live in the device keychain (expo-secure-store) and in this context.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [user, setUser] = useState<SafeUser | null>(null);

  const logout = useCallback(async () => {
    setAuthToken(null);
    setToken(null); setRole(null); setUser(null);
    await Promise.all([storage.remove(K.token), storage.remove(K.role), storage.remove(K.user)]);
    router.replace("/login");
  }, []);

  useEffect(() => { setOnUnauthorized(() => { void logout(); }); }, [logout]);

  useEffect(() => {
    (async () => {
      try {
        const [t, r, u] = await Promise.all([storage.get(K.token), storage.get(K.role), storage.get(K.user)]);
        if (t && r) {
          setAuthToken(t);
          setToken(t); setRole(r as Role);
          try { setUser(u ? JSON.parse(u) : null); } catch { setUser(null); }
        }
      } finally { setReady(true); }
    })();
  }, []);

  const saveSession = useCallback(async (t: string, u: SafeUser, r: Role) => {
    setAuthToken(t);
    setToken(t); setRole(r); setUser(u);
    await Promise.all([storage.set(K.token, t), storage.set(K.role, r), storage.set(K.user, JSON.stringify(u))]);
  }, []);

  const updateStoredUser = useCallback((patch: Partial<SafeUser>) => {
    setUser((cur) => {
      if (!cur) return cur;
      const next = { ...cur, ...patch };
      void storage.set(K.user, JSON.stringify(next));
      return next;
    });
  }, []);

  const value = useMemo(() => ({ ready, token, role, user, saveSession, updateStoredUser, logout }), [ready, token, role, user, saveSession, updateStoredUser, logout]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
