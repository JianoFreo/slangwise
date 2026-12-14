import BackButton from "@/components/BackButton";
import TamaBa from "@/components/dataset/TamaBa";
import { PageTitle, Screen } from "@/components/ui";

export default function TamaBaPage() {
  return (
    <Screen>
      <BackButton label="Home" />
      <PageTitle title="Which sounds right?" subtitle="Which one sounds like a real person? Your votes teach Slangwise." />
      <TamaBa />
    </Screen>
  );
}
