import { useState } from "react";
import { Card, PageTitle, Screen, T } from "@/components/ui";
import EntryForm, { blankEntry } from "@/components/dataset/EntryForm";
import { color } from "@/theme/tokens";
import LanguageGate from "../components/LanguageGate";
import { useContributor } from "../Contributor";

export default function AddEntryPage() {
  const { languages, reloadStats } = useContributor();
  const [added, setAdded] = useState<string | null>(null);
  return (
    <Screen>
      <PageTitle title="Add an entry" subtitle="How do people actually say it? Another reviewer will approve it." />
      <LanguageGate>
        {added && <Card style={{ borderColor: color.emerald500, backgroundColor: color.emerald50 }}><T weight="semibold" tone={color.ink}>Added “{added}” to the review queue. Salamat!</T></Card>}
        <Card>
          <EntryForm key={added ?? "new"} initial={blankEntry(languages[0]?.language_code)} languages={languages} isAdmin={false}
            onSaved={(e) => { setAdded(e.text); reloadStats(); }} />
        </Card>
      </LanguageGate>
    </Screen>
  );
}
