import AccountCard from "@/components/AccountCard";
import { PageTitle, Screen } from "@/components/ui";

export default function AccountPage() {
  return (
    <Screen>
      <PageTitle title="Account" />
      <AccountCard />
    </Screen>
  );
}
