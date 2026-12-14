import { useState } from "react";
import { Plus } from "lucide-react-native";
import type { Language } from "@/interface";
import { useApi } from "@/lib/useApi";
import { Button, PageTitle, Screen, Sheet } from "@/components/ui";
import EntryList from "@/components/dataset/EntryList";
import EntryForm, { blankEntry } from "@/components/dataset/EntryForm";

export default function DatasetsPage() {
  const langs = useApi<{ languages: Language[] }>("/api/admin/languages");
  const [adding, setAdding] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const languages = langs.data?.languages ?? [];
  return (
    <Screen>
      <PageTitle title="Data Studio" subtitle="Only approved entries reach the AI. Every change is recorded in history."
        actions={<Button size="sm" icon={(p) => <Plus {...p} />} onPress={() => setAdding(true)}>New</Button>} />
      <EntryList languages={languages} isAdmin reloadKey={reloadKey} />
      <Sheet open={adding} onClose={() => setAdding(false)} title="New dataset entry">
        {adding && <EntryForm initial={{ ...blankEntry(), status: "approved" }} languages={languages} isAdmin onSaved={() => { setAdding(false); setReloadKey((k) => k + 1); }} />}
      </Sheet>
    </Screen>
  );
}
