import { View } from "react-native";
import { Card, PageTitle, Screen, T } from "@/components/ui";
import EntryList from "@/components/dataset/EntryList";
import LanguageGate from "../components/LanguageGate";
import { useContributor, type ContributorStats } from "../Contributor";

function StatsRow({ stats }: { stats: ContributorStats }) {
  const items = [
    ["Submitted", stats.submitted], ["Approved", stats.approved], ["Pending", stats.pending],
    ["Approval rate", stats.approval_rate === null ? "-" : `${stats.approval_rate}%`], ["Reviews done", stats.reviews_done], ["Votes", stats.votes],
  ] as const;
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {items.map(([k, v]) => (
        <Card key={k} style={{ flexBasis: "30%", flexGrow: 1, padding: 12, alignItems: "center" }}>
          <T variant="h2">{String(v)}</T>
          <T variant="xs" weight="semibold" center style={{ textTransform: "uppercase" }}>{k}</T>
        </Card>
      ))}
    </View>
  );
}

export default function MyEntriesPage() {
  const { languages, stats } = useContributor();
  return (
    <Screen>
      <PageTitle title="My contributions" />
      <LanguageGate>
        {stats && <StatsRow stats={stats} />}
        <EntryList languages={languages} isAdmin={false} mine />
      </LanguageGate>
    </Screen>
  );
}
