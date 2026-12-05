import RoleShell, { type NavItem } from "../../components/RoleShell";
import { usePage } from "../../lib/usePage";
import { Empty } from "../../components/ui";

type Page = "home" | "courses" | "studio" | "chat" | "tama-ba" | "profile";
const NAV: NavItem<Page>[] = [
  { page: "home", label: "Home", icon: "🏠" },
  { page: "courses", label: "Courses", icon: "🛺" },
  { page: "studio", label: "Studio", icon: "🎛️" },
  { page: "tama-ba", label: "Tama ba?", icon: "🗳️" },
  { page: "profile", label: "Profile", icon: "🏅" },
];

export default function Learner() {
  const { page, go } = usePage<Page>("home");
  return (
    <RoleShell nav={NAV} page={page} onNavigate={(p) => go(p)}>
      <Empty title="Coming up next">Learner pages are added in phase 3.</Empty>
    </RoleShell>
  );
}
