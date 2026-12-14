import { router } from "expo-router";
import { Stack } from "expo-router/stack";
import { BookOpen, Database, ListChecks, Menu, Users } from "lucide-react-native";
import type { NavItem } from "@/components/RoleShell";
import ProtectedRoute from "@/lib/ProtectedRoute";
import { color } from "@/theme/tokens";

/** Same page names as the web Admin shell (frontend/src/users/admin/Admin.tsx). */
export type AdminPage = "courses" | "course" | "paths" | "datasets" | "imports" | "review-queue" | "vote-results" | "personas" | "languages" | "users" | "activity" | "sandbox";

/** The web shell's mobile tab bar: the four most used pages, everything else under More. */
export const NAV: NavItem[] = [
  { name: "index", label: "Courses", icon: BookOpen },
  { name: "datasets", label: "Datasets", icon: Database },
  { name: "review", label: "Review", icon: ListChecks },
  { name: "users", label: "Users", icon: Users },
  { name: "more", label: "More", icon: Menu },
];

/** go(page, { id }) like the web shell's ?page= routing. */
export function go(p: AdminPage, extra: Record<string, string> = {}) {
  const id = extra.id;
  switch (p) {
    case "courses": return router.navigate("/admin");
    case "datasets": return router.navigate("/admin/datasets");
    case "review-queue": return router.navigate("/admin/review");
    case "users": return router.navigate("/admin/users");
    case "course": return id && router.push({ pathname: "/admin/course/[id]", params: { id } });
    case "sandbox": return id && router.push({ pathname: "/admin/sandbox/[id]", params: { id } });
    case "paths": return router.push("/admin/paths");
    case "imports": return router.push("/admin/imports");
    case "vote-results": return router.push("/admin/vote-results");
    case "personas": return router.push("/admin/personas");
    case "languages": return router.push("/admin/languages");
    case "activity": return router.push("/admin/activity");
  }
}

/** Admin shell: guard and the screen stack. Pages load their own data, as on the web. */
export default function Admin() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.paper } }} />
    </ProtectedRoute>
  );
}
