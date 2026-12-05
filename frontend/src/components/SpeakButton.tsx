import { useEffect, useState } from "react";
import { Volume2 } from "lucide-react";
import { speakNatural, warmUpVoice } from "../lib/tts";
import { cx } from "./ui";

/** Small speaker button: plays the text in a natural Filipino voice. */
export default function SpeakButton({ text, languageCode, className }: { text: string; languageCode?: string; className?: string }) {
  const [busy, setBusy] = useState(false);
  useEffect(() => { warmUpVoice(languageCode); }, [languageCode]); // start downloading the Filipino voice in the background
  return (
    <button type="button" aria-label="Listen" title="Listen" disabled={busy}
      onClick={async () => { setBusy(true); await speakNatural(text, languageCode); setBusy(false); }}
      className={cx("inline-grid size-8 shrink-0 place-items-center rounded-full text-stone-500 transition hover:bg-stone-100 hover:text-ink disabled:animate-pulse", className)}>
      <Volume2 className="size-4" aria-hidden />
    </button>
  );
}
