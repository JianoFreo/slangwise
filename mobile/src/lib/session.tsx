import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { router } from "expo-router";
import type { Role, SafeUser } from "@/interface";
import { configureApi } from "./api";
import { storage } from "./storage";

const K = { token: "sw.token", role: "sw.role", user: "sw.user" } as const;

/** Each role's own area. Contributors and admins can also open the learner area. */
export const homeFor = (role: Role) => (role === "admin" ? "/admin" : role === "contributor" ? "/contribute" : "/learn") as "/admin" | "/contribute" | "/learn";

interface Session {
  ready: boolean;
  token: string | null;
  role: Role | null;
  user: SafeUser | null;
  signIn: (token: string, user: SafeUser, role: Role) => Promise<void>;
  updateUser: (patch: Partial<SafeUser>) => void;
  signOut: () => Promise<void>;
}
const Ctx = createContext<Session>(null!);
export const useSession = () => useContext(Ctx);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [user, setUser] = useState<SafeUser | null>(null);
  const tokenRef = useRef<string | null>(null);
  tokenRef.current = token;

  const signOut = useCallback(async () => {
    tokenRef.current = null;
    setToken(null); setRole(null); setUser(null);
    await Promise.all([storage.remove(K.token), storage.remove(K.role), storage.remove(K.user)]);
    router.replace("/login");
  }, []);

  useEffect(() => {
    configureApi({ getToken: () => tokenRef.current, onUnauthorized: () => { void signOut(); } });
  }, [signOut]);

  useEffect(() => {
    (async () => {
      try {
        const [t, r, u] = await Promise.all([storage.get(K.token), storage.get(K.role), storage.get(K.user)]);
        if (t && r) {
          tokenRef.current = t;
          setToken(t); setRole(r as Role);
          try { setUser(u ? JSON.parse(u) : null); } catch { setUser(null); }
        }
      } finally { setReady(true); }
    })();
  }, []);

  const signIn = useCallback(async (t: string, u: SafeUser, r: Role) => {
    tokenRef.current = t;
    setToken(t); setRole(r); setUser(u);
    await Promise.all([storage.set(K.token, t), storage.set(K.role, r), storage.set(K.user, JSON.stringify(u))]);
  }, []);

  const updateUser = useCallback((patch: Partial<SafeUser>) => {
    setUser((cur) => {
      if (!cur) return cur;
      const next = { ...cur, ...patch };
      void storage.set(K.user, JSON.stringify(next));
      return next;
    });
  }, []);

  const value = useMemo(() => ({ ready, token, role, user, signIn, updateUser, signOut }), [ready, token, role, user, signIn, updateUser, signOut]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
