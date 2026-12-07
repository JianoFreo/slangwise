import { createContext, useContext, useEffect, useState } from "react";
import { BookOpen, Flame, Home, MessagesSquare, SlidersHorizontal, Sparkles, UserRound, Vote } from "lucide-react";
import RoleShell, { type NavItem } from "../../components/RoleShell";
import { usePage } from "../../lib/usePage";
import { api } from "../../lib/axios";
import type { Badge, Certificate, Level, SafeUser, StreakSummary } from "../../interface";
import { currentUser } from "../../lib/session";
import { CountUp } from "../../components/ui";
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
  { page: "home", label: "Home", icon: <Home /> },
  { page: "courses", label: "Courses", icon: <BookOpen /> },
  { page: "studio", label: "Studio", icon: <SlidersHorizontal /> },
  { page: "chat", label: "Chat", icon: <MessagesSquare /> },
  { page: "tama-ba", label: "Tama ba?", icon: <Vote /> },
  { page: "profile", label: "Profile", icon: <UserRound /> },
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
    <div className="flex items-center gap-1.5 text-sm font-semibold">
      <button onClick={() => go("profile")} title={`${user?.streak_days ?? 0}-day streak`} className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-orange-600 ring-1 ring-stone-200 transition hover:ring-orange-300">
        <Flame className="size-4" aria-hidden /><CountUp value={user?.streak_days ?? 0} /><span className="sr-only">day streak</span>
      </button>
      <button onClick={() => go("profile")} title="Total XP" className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-brand-700 ring-1 ring-stone-200 transition hover:ring-brand-300">
        <Sparkles className="size-4" aria-hidden /><CountUp value={user?.xp ?? 0} /><span className="sr-only">XP</span>
      </button>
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
