import { useState } from "react";
import { useApi } from "../../../lib/useApi";
import type { Language } from "../../../interface";
import { Button, Modal, PageTitle } from "../../../components/ui";
import EntryTable from "../../../components/dataset/EntryTable";
import EntryForm, { blankEntry } from "../../../components/dataset/EntryForm";

export default function DatasetsPage() {
  const langs = useApi<{ languages: Language[] }>("/api/admin/languages");
  const [adding, setAdding] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const languages = langs.data?.languages ?? [];
  return (
    <div className="space-y-4">
      <PageTitle title="Data Studio" subtitle="Only approved entries reach the AI. Every change is recorded in history."
        actions={<Button onClick={() => setAdding(true)}>+ New entry</Button>} />
      <EntryTable languages={languages} isAdmin reloadKey={reloadKey} />
      <Modal open={adding} onClose={() => setAdding(false)} title="New dataset entry" wide>
        {adding && <EntryForm initial={{ ...blankEntry(), status: "approved" }} languages={languages} isAdmin onSaved={() => { setAdding(false); setReloadKey((k) => k + 1); }} />}
      </Modal>
    </div>
  );
}
