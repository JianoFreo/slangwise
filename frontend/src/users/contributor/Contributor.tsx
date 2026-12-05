import RoleShell, { type NavItem } from "../../components/RoleShell";
import { usePage } from "../../lib/usePage";
import { Empty } from "../../components/ui";

type Page = "review" | "add" | "mine" | "tama-ba";
const NAV: NavItem<Page>[] = [
  { page: "review", label: "Review queue", icon: "✅" },
  { page: "add", label: "Add entry", icon: "➕" },
  { page: "mine", label: "My contributions", icon: "📚" },
  { page: "tama-ba", label: "Tama ba?", icon: "🗳️" },
];

export default function Contributor() {
  const { page, go } = usePage<Page>("review");
  return (
    <RoleShell nav={NAV} page={page} onNavigate={(p) => go(p)}>
      <Empty title="Coming up next">Contributor pages are added in phase 6.</Empty>
    </RoleShell>
  );
}
