import type { Language } from "@/interface";
import { useApi } from "@/lib/useApi";
import { PageTitle, Screen } from "@/components/ui";
import ReviewQueue from "@/components/dataset/ReviewQueue";

export default function ReviewQueuePage() {
  const langs = useApi<{ languages: Language[] }>("/api/admin/languages");
  return (
    <Screen>
      <PageTitle title="Review queue" subtitle="Learner suggestions, AI drafts, imports and contributor submissions. Nothing reaches the AI until a human approves it." />
      <ReviewQueue languages={langs.data?.languages ?? []} isAdmin />
    </Screen>
  );
}
