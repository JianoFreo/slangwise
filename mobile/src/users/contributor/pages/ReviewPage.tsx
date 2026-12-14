import { PageTitle, Screen } from "@/components/ui";
import ReviewQueue from "@/components/dataset/ReviewQueue";
import LanguageGate from "../components/LanguageGate";
import { useContributor } from "../Contributor";

export default function ReviewPage() {
  const { languages } = useContributor();
  return (
    <Screen>
      <PageTitle title="Review queue" subtitle={`Your languages: ${languages.map((l) => l.name).join(", ")}. Nothing reaches the AI until a human approves it.`} />
      <LanguageGate><ReviewQueue languages={languages} isAdmin={false} /></LanguageGate>
    </Screen>
  );
}
