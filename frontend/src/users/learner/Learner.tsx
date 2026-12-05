import { createContext, useContext, useEffect, useState } from "react";
import RoleShell, { type NavItem } from "../../components/RoleShell";
import { usePage } from "../../lib/usePage";
import { api } from "../../lib/axios";
import type { Badge, Certificate, Level, SafeUser } from "../../interface";
import { currentUser } from "../../lib/session";
import HomePage from "./pages/HomePage";
import CatalogPage from "./pages/CatalogPage";
import CoursePage from "./pages/CoursePage";
import LessonPage from "./pages/LessonPage";
import ProfilePage from "./pages/ProfilePage";
import StudioPage from "./pages/StudioPage";
import ChatPage from "./pages/ChatPage";
import TamaBaPage from "./pages/TamaBaPage";

export type LearnerPage = "home" | "courses" | "course" | "lesson" | "studio" | "chat" | "tama-ba" | "profile";
const NAV: NavItem<LearnerPage>[] = [
  { page: "home", label: "Home", icon: "🏠" },
  { page: "courses", label: "Courses", icon: "🛺" },
  { page: "studio", label: "Studio", icon: "🎛️" },
  { page: "chat", label: "Chat", icon: "💬" },
  { page: "tama-ba", label: "Tama ba?", icon: "🗳️" },
  { page: "profile", label: "Profile", icon: "🏅" },
];

export interface ProfileData {
  user: SafeUser;
  level: Level;
  badges: (Badge & { earned: boolean })[];
  certificates: Certificate[];
  stats: { lessons_completed: number; attempts: number; avg_tunog_tao: number; suggestions: number };
}

interface Ctx {
  go: (p: LearnerPage, extra?: Record<string, string>) => void;
  params: URLSearchParams;
  profile: ProfileData | null;
  refreshProfile: () => void;
}
const LearnerCtx = createContext<Ctx>(null!);
export const useLearner = () => useContext(LearnerCtx);

export default function Learner() {
  const { page, go, params } = usePage<LearnerPage>("home");
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const refreshProfile = () => { api.get<ProfileData>("/api/learner/profile").then((r) => setProfile(r.data)).catch(() => {}); };
  useEffect(refreshProfile, []);
  useEffect(() => { window.scrollTo(0, 0); }, [page, params.get("id")]);

  const user = profile?.user ?? currentUser();
  const navPage: LearnerPage = page === "course" || page === "lesson" ? "courses" : page;
  const badge = (
    <div className="flex items-center gap-2 text-sm font-extrabold">
      <span title="Tuloy-tuloy streak" className="rounded-full bg-orange-100 px-2.5 py-1 text-orange-700">🔥 {user?.streak_days ?? 0}</span>
      <span title="XP" className="rounded-full bg-sun-100 px-2.5 py-1 text-amber-800">⭐ {user?.xp ?? 0}</span>
    </div>
  );
  return (
    <LearnerCtx.Provider value={{ go, params, profile, refreshProfile }}>
      <RoleShell nav={NAV} page={navPage} onNavigate={(p) => go(p)} badge={badge}>
        {page === "home" && <HomePage />}
        {page === "courses" && <CatalogPage />}
        {page === "course" && <CoursePage courseId={params.get("id") ?? ""} />}
        {page === "lesson" && <LessonPage lessonId={params.get("id") ?? ""} />}
        {page === "studio" && <StudioPage />}
        {page === "chat" && <ChatPage sessionId={params.get("id")} />}
        {page === "tama-ba" && <TamaBaPage />}
        {page === "profile" && <ProfilePage />}
      </RoleShell>
    </LearnerCtx.Provider>
  );
}
