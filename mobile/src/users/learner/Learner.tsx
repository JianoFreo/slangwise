import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { router } from "expo-router";
import { Stack } from "expo-router/stack";
import { BookOpen, Home, MessagesSquare, SlidersHorizontal, UserRound } from "lucide-react-native";
import type { Badge, Certificate, Level, SafeUser, StreakSummary } from "@/interface";
import type { NavItem } from "@/components/RoleShell";
import ProtectedRoute from "@/lib/ProtectedRoute";
import { api } from "@/lib/axios";
import { useSession } from "@/lib/session";
import { color } from "@/theme/tokens";

/** Same page names as the web Learner shell (frontend/src/users/learner/Learner.tsx). */
export type LearnerPage = "home" | "courses" | "course" | "lesson" | "studio" | "chat" | "tama-ba" | "profile";

/** Bottom tabs; "course", "lesson", a chat session and "tama-ba" are pushed on top of them. */
export const NAV: NavItem[] = [
  { name: "index", label: "Home", icon: Home },
  { name: "courses", label: "Courses", icon: BookOpen },
  { name: "studio", label: "Studio", icon: SlidersHorizontal },
  { name: "chat", label: "Chat", icon: MessagesSquare },
  { name: "profile", label: "Profile", icon: UserRound },
];

export interface ProfileData {
  user: SafeUser;
  level: Level;
  streak: StreakSummary;
  badges: (Badge & { earned: boolean })[];
  certificates: Certificate[];
  stats: { lessons_completed: number; attempts: number; avg_tunog_tao: number; suggestions: number };
}

interface Ctx {
  go: (p: LearnerPage, extra?: Record<string, string>) => void;
  profile: ProfileData | null;
  refreshProfile: () => void;
}
const LearnerCtx = createContext<Ctx>(null!);
export const useLearner = () => useContext(LearnerCtx);

/** go(page, { id }) like the web shell's ?page= routing, mapped onto Expo Router screens. */
function go(p: LearnerPage, extra: Record<string, string> = {}) {
  const id = extra.id;
  switch (p) {
    case "home": return router.navigate("/learn");
    case "courses": return router.navigate("/learn/courses");
    case "studio": return router.navigate("/learn/studio");
    case "profile": return router.navigate("/learn/profile");
    case "tama-ba": return router.push("/learn/tama-ba");
    case "course": return id ? router.push({ pathname: "/learn/course/[id]", params: { id } }) : router.navigate("/learn/courses");
    case "lesson": return id && router.push({ pathname: "/learn/lesson/[id]", params: { id } });
    case "chat": return id ? router.push({ pathname: "/learn/session/[id]", params: { id } }) : router.navigate("/learn/chat");
  }
}

/** Learner shell: guard, shared profile (XP, streak, level, badges) and the screen stack. */
export default function Learner() {
  const { updateStoredUser } = useSession();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const refreshProfile = useCallback(() => {
    api.get<ProfileData>("/api/learner/profile").then((r) => { setProfile(r.data); updateStoredUser(r.data.user); }).catch(() => {});
  }, [updateStoredUser]);
  useEffect(refreshProfile, [refreshProfile]);

  return (
    <ProtectedRoute allowedRoles={["learner", "contributor", "admin"]}>
      <LearnerCtx.Provider value={{ go, profile, refreshProfile }}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.paper } }} />
      </LearnerCtx.Provider>
    </ProtectedRoute>
  );
}
