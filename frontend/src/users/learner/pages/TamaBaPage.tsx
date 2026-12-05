import { PageTitle } from "../../../components/ui";
import TamaBa from "../../../components/dataset/TamaBa";

export default function TamaBaPage() {
  return (
    <div className="space-y-4">
      <PageTitle title="Which sounds right?" subtitle="Which one sounds like a real person? Your votes teach Slangwise." />
      <TamaBa />
    </div>
  );
}
