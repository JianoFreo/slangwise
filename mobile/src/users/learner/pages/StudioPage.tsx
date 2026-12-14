import { useState } from "react";
import { Laugh, Languages, ScanSearch, SearchCode } from "lucide-react-native";
import type { Language } from "@/interface";
import { useApi } from "@/lib/useApi";
import { ErrorNote, Loading, PageTitle, Screen, Tabs } from "@/components/ui";
import TranslateTab from "../components/Studio/TranslateTab";
import DetectTab from "../components/Studio/DetectTab";
import NormalizeTab from "../components/Studio/NormalizeTab";
import LaughTab from "../components/Studio/LaughTab";

type Tab = "translate" | "detect" | "normalize" | "laugh";

/** Translator Studio. Port of frontend/src/users/learner/pages/StudioPage.tsx. */
export default function StudioPage() {
  const [tab, setTab] = useState<Tab>("translate");
  const langs = useApi<{ languages: Language[] }>("/api/public/languages");
  const languages = langs.data?.languages ?? [];
  return (
    <Screen>
      <PageTitle title="Translator Studio" subtitle="Translate, check and decode everyday Filipino." />
      <Tabs scrollable value={tab} onChange={setTab} items={[
        { value: "translate", label: "Translate", icon: (p) => <Languages {...p} /> },
        { value: "detect", label: "Human check", icon: (p) => <ScanSearch {...p} /> },
        { value: "normalize", label: "Decoder", icon: (p) => <SearchCode {...p} /> },
        { value: "laugh", label: "Laughs", icon: (p) => <Laugh {...p} /> },
      ]} />
      <ErrorNote message={langs.error} onRetry={langs.reload} />
      {/* wait for languages so the tabs start on the learner's own language */}
      {langs.loading ? <Loading /> : (
        <>
          {tab === "translate" && <TranslateTab languages={languages} />}
          {tab === "detect" && <DetectTab languages={languages} />}
          {tab === "normalize" && <NormalizeTab />}
          {tab === "laugh" && <LaughTab />}
        </>
      )}
    </Screen>
  );
}
