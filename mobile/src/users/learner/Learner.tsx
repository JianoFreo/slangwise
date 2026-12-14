import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Badge, Certificate, Level, SafeUser, StreakSummary } from "@/interface";
import { api } from "./api";
import { useSession } from "./session";

export interface ProfileData {
  user: SafeUser;
  level: Level;
  streak: StreakSummary;
  badges: (Badge & { earned: boolean })[];
  certificates: Certificate[];
  stats: { lessons_completed: number; attempts: number; avg_tunog_tao: number; suggestions: number };
}

interface Ctx { profile: ProfileData | null; refreshProfile: () => Promise<void> }
const LearnerCtx = createContext<Ctx>({ profile: null, refreshProfile: async () => {} });
export const useLearner = () => useContext(LearnerCtx);

/** Learner profile (XP, streak, level, badges) shared by every learner screen, like the web Learner shell. */
export function LearnerProvider({ children }: { children: ReactNode }) {
  const { updateUser } = useSession();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const refreshProfile = useCallback(async () => {
    try {
      const r = await api.get<ProfileData>("/api/learner/profile");
      setProfile(r.data);
      updateUser(r.data.user);
    } catch { /* screens show their own errors */ }
  }, [updateUser]);
  useEffect(() => { void refreshProfile(); }, [refreshProfile]);
  return <LearnerCtx.Provider value={{ profile, refreshProfile }}>{children}</LearnerCtx.Provider>;
}
