import RoleShell, { type NavItem } from "../../components/RoleShell";
import { usePage } from "../../lib/usePage";
import { Empty } from "../../components/ui";

type Page = "dashboard" | "courses" | "paths" | "datasets" | "imports" | "review-queue" | "vote-results" | "personas" | "languages" | "users" | "activity";
const NAV: NavItem<Page>[] = [
  { page: "dashboard", label: "Dashboard", icon: "📊" },
  { page: "courses", label: "Courses", icon: "🛺" },
  { page: "datasets", label: "Datasets", icon: "🗂️" },
  { page: "review-queue", label: "Review", icon: "✅" },
  { page: "users", label: "Users", icon: "👥" },
];

export default function Admin() {
  const { page, go } = usePage<Page>("dashboard");
  return (
    <RoleShell nav={NAV} page={page} onNavigate={(p) => go(p)}>
      <Empty title="Coming up next">Admin pages are added in phases 3 to 8.</Empty>
    </RoleShell>
  );
}
