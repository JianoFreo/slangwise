import { createContext, useContext } from "react";
import { Stack } from "expo-router/stack";
import { BookMarked, ListChecks, Plus, UserRound, Vote } from "lucide-react-native";
import type { Language } from "@/interface";
import type { NavItem } from "@/components/RoleShell";
import ProtectedRoute from "@/lib/ProtectedRoute";
import { useApi } from "@/lib/useApi";
import { color } from "@/theme/tokens";

/** Same pages as the web Contributor shell, plus Account (the web sidebar footer). */
export const NAV: NavItem[] = [
  { name: "index", label: "Review", icon: ListChecks },
  { name: "add", label: "Add entry", icon: Plus },
  { name: "mine", label: "Mine", icon: BookMarked },
  { name: "tama-ba", label: "Tama ba?", icon: Vote },
  { name: "account", label: "Account", icon: UserRound },
];

export interface ContributorStats { submitted: number; approved: number; rejected: number; pending: number; reviews_done: number; votes: number; approval_rate: number | null }

interface Ctx {
  /** Languages this contributor may review (all of them for an admin). */
  languages: Language[];
  /** null while loading; [] when an admin has not assigned any language yet. */
  assigned: string[] | null;
  loading: boolean;
  error: string | null;
  stats: ContributorStats | null;
  reloadStats: () => void;
}
const ContributorCtx = createContext<Ctx>(null!);
export const useContributor = () => useContext(ContributorCtx);

/** Contributor shell: guard, assigned languages and stats shared by every page. */
export default function Contributor() {
  const langs = useApi<{ languages: Language[] }>("/api/public/languages");
  const stats = useApi<{ stats: ContributorStats; languages: string[] | null }>("/api/contributor/stats");
  const mine = stats.data?.languages ?? null;
  // contributors only see and edit their assigned languages
  const languages = (langs.data?.languages ?? []).filter((l) => !mine || mine.includes(l.language_code));
  return (
    <ProtectedRoute allowedRoles={["contributor", "admin"]}>
      <ContributorCtx.Provider value={{
        languages, assigned: stats.loading ? null : mine, loading: langs.loading || stats.loading,
        error: langs.error ?? stats.error, stats: stats.data?.stats ?? null, reloadStats: stats.reload,
      }}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.paper } }} />
      </ContributorCtx.Provider>
    </ProtectedRoute>
  );
}
