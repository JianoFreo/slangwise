import { PageTitle, Screen } from "@/components/ui";
import TamaBa from "@/components/dataset/TamaBa";

export default function TamaBaPage() {
  return (
    <Screen>
      <PageTitle title="Which sounds right?" subtitle="Which one sounds natural?" />
      <TamaBa weightNote="Contributor votes count 3× a learner's." />
    </Screen>
  );
}
