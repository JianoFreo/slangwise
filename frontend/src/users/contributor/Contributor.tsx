import { useState } from "react";
import { BookMarked, ListChecks, Plus, Vote } from "lucide-react";
import RoleShell, { type NavItem } from "../../components/RoleShell";
import { usePage } from "../../lib/usePage";
import { useApi } from "../../lib/useApi";
import type { Language } from "../../interface";
import { Card, Empty, Loading, PageTitle } from "../../components/ui";
import ReviewQueue from "../../components/dataset/ReviewQueue";
import EntryForm, { blankEntry } from "../../components/dataset/EntryForm";
import EntryTable from "../../components/dataset/EntryTable";
import TamaBa from "../../components/dataset/TamaBa";

type Page = "review" | "add" | "mine" | "tama-ba";
const NAV: NavItem<Page>[] = [
  { page: "review", label: "Review queue", icon: <ListChecks /> },
  { page: "add", label: "Add entry", icon: <Plus /> },
  { page: "mine", label: "My contributions", icon: <BookMarked /> },
  { page: "tama-ba", label: "Tama ba?", icon: <Vote /> },
];
interface Stats { submitted: number; approved: number; rejected: number; pending: number; reviews_done: number; votes: number; approval_rate: number | null }

function StatsRow({ stats }: { stats: Stats }) {
  const items = [
    ["Submitted", stats.submitted], ["Approved", stats.approved], ["Pending", stats.pending],
    ["Approval rate", stats.approval_rate === null ? "-" : `${stats.approval_rate}%`], ["Reviews done", stats.reviews_done], ["Votes", stats.votes],
  ] as const;
  return (
    <div className="grid grid-cols-3 gap-2 lg:grid-cols-6">
      {items.map(([k, v]) => <Card key={k} className="p-3 text-center"><p className="font-display text-2xl font-semibold">{v}</p><p className="text-xs font-semibold uppercase text-stone-500">{k}</p></Card>)}
    </div>
  );
}

export default function Contributor() {
  const { page, go } = usePage<Page>("review");
  const langs = useApi<{ languages: Language[] }>("/api/public/languages");
  const stats = useApi<{ stats: Stats; languages: string[] | null }>("/api/contributor/stats");
  const [added, setAdded] = useState<string | null>(null);
  const mine = stats.data?.languages;
  // contributors only see and edit their assigned languages
  const languages = (langs.data?.languages ?? []).filter((l) => !mine || mine.includes(l.language_code));

  let body;
  if (langs.loading || stats.loading) body = <Loading />;
  else if (mine && mine.length === 0) body = <Empty title="No languages assigned yet">Ask an admin to assign you the languages you can review.</Empty>;
  else if (page === "review") body = (
    <div className="space-y-4">
      <PageTitle title="Review queue" subtitle={`Your languages: ${languages.map((l) => l.name).join(", ")}. Nothing reaches the AI until a human approves it.`} />
      <ReviewQueue languages={languages} isAdmin={false} />
    </div>
  );
  else if (page === "add") body = (
    <div className="space-y-4">
      <PageTitle title="Add an entry" subtitle="How do people actually say it? Another reviewer will approve it." />
      {added && <Card className="border-emerald-500 bg-emerald-50 font-semibold">Added “{added}” to the review queue. Salamat!</Card>}
      <Card><EntryForm key={added ?? "new"} initial={blankEntry(languages[0]?.language_code)} languages={languages} isAdmin={false} onSaved={(e) => { setAdded(e.text); stats.reload(); }} /></Card>
    </div>
  );
  else if (page === "mine") body = (
    <div className="space-y-4">
      <PageTitle title="My contributions" />
      {stats.data && <StatsRow stats={stats.data.stats} />}
      <EntryTable languages={languages} isAdmin={false} mine />
    </div>
  );
  else body = (
    <div className="space-y-4">
      <PageTitle title="Which sounds right?" subtitle="Which one sounds natural?" />
      <TamaBa weightNote="Contributor votes count 3× a learner's." />
    </div>
  );
  return <RoleShell nav={NAV} page={page} onNavigate={(p) => go(p)}>{body}</RoleShell>;
}
