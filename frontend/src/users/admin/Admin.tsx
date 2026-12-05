import { Activity, BookOpen, Database, FileUp, Globe, LayoutDashboard, ListChecks, Route, Users, Vote, Drama } from "lucide-react";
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
  { page: "dashboard", label: "Dashboard", icon: <LayoutDashboard /> },
  { page: "courses", label: "Courses", icon: <BookOpen /> },
  { page: "paths", label: "Paths", icon: <Route />, mobile: false },
  { page: "datasets", label: "Datasets", icon: <Database /> },
  { page: "review-queue", label: "Review", icon: <ListChecks /> },
  { page: "imports", label: "Import/Export", icon: <FileUp />, mobile: false },
  { page: "vote-results", label: "Tama ba?", icon: <Vote />, mobile: false },
  { page: "personas", label: "Personas", icon: <Drama />, mobile: false },
  { page: "languages", label: "Languages", icon: <Globe />, mobile: false },
  { page: "users", label: "Users", icon: <Users /> },
  { page: "activity", label: "Activity", icon: <Activity />, mobile: false },
];

export default function Admin() {
  const { page, go, params } = usePage<AdminPage>("dashboard");
  const id = params.get("id");
  return (
    <RoleShell nav={NAV} page={page} onNavigate={(p) => go(p)}>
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
