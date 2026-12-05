import RoleShell, { type NavItem } from "../../components/RoleShell";
import { usePage } from "../../lib/usePage";
import CoursesPage from "./pages/CoursesPage";
import CourseEditorPage from "./pages/CourseEditorPage";
import PathsPage from "./pages/PathsPage";
import LanguagesPage from "./pages/LanguagesPage";
import DashboardPage from "./pages/DashboardPage";
import DatasetsPage from "./pages/DatasetsPage";
import ImportsPage from "./pages/ImportsPage";
import ReviewQueuePage from "./pages/ReviewQueuePage";
import VoteResultsPage from "./pages/VoteResultsPage";
import PersonasPage from "./pages/PersonasPage";
import UsersPage from "./pages/UsersPage";
import ActivityPage from "./pages/ActivityPage";

export type AdminPage = "dashboard" | "courses" | "paths" | "datasets" | "imports" | "review-queue" | "vote-results" | "personas" | "languages" | "users" | "activity";
const NAV: NavItem<AdminPage>[] = [
  { page: "dashboard", label: "Dashboard", icon: "📊" },
  { page: "courses", label: "Courses", icon: "🛺" },
  { page: "paths", label: "Paths", icon: "🛣️", mobile: false },
  { page: "datasets", label: "Datasets", icon: "🗂️" },
  { page: "review-queue", label: "Review", icon: "✅" },
  { page: "imports", label: "Import/Export", icon: "📥", mobile: false },
  { page: "vote-results", label: "Tama ba?", icon: "🗳️", mobile: false },
  { page: "personas", label: "Personas", icon: "🎭", mobile: false },
  { page: "languages", label: "Languages", icon: "🌏", mobile: false },
  { page: "users", label: "Users", icon: "👥" },
  { page: "activity", label: "Activity", icon: "🧾", mobile: false },
];

export default function Admin() {
  const { page, go, params } = usePage<AdminPage>("dashboard");
  const id = params.get("id");
  return (
    <RoleShell nav={NAV} page={page} onNavigate={(p) => go(p)}>
      {/* mobile: secondary pages reachable from here */}
      <div className="mb-4 flex gap-2 overflow-x-auto md:hidden">
        {NAV.filter((n) => n.mobile === false).map((n) => (
          <button key={n.page} onClick={() => go(n.page)} className="whitespace-nowrap rounded-full border-2 border-stone-200 bg-white px-3 py-1.5 text-xs font-extrabold">{n.icon} {n.label}</button>
        ))}
      </div>
      {page === "dashboard" && <DashboardPage go={go} />}
      {page === "courses" && (id ? <CourseEditorPage courseId={id} onBack={() => go("courses")} /> : <CoursesPage onOpen={(cid) => go("courses", { id: cid })} />)}
      {page === "paths" && <PathsPage onOpen={(cid) => go("courses", { id: cid })} />}
      {page === "datasets" && <DatasetsPage />}
      {page === "imports" && <ImportsPage />}
      {page === "review-queue" && <ReviewQueuePage />}
      {page === "vote-results" && <VoteResultsPage />}
      {page === "personas" && <PersonasPage />}
      {page === "languages" && <LanguagesPage />}
      {page === "users" && <UsersPage />}
      {page === "activity" && <ActivityPage />}
    </RoleShell>
  );
}
