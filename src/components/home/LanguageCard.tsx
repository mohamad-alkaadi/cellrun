import LanguageStamp from "@/components/common/badges/LanguageStamp";
import { useHome } from "@/context/HomeContext";
import { useToolchains } from "@/context/ToolchainContext";
import type { Language } from "@/lib/runners/types";
import { LANGUAGE_LABELS } from "@/lib/toolchains/status";

/** One index tab: creates and opens a notebook, or opens the install guide when the toolchain is missing. */
export default function LanguageCard({ language }: { language: Language }) {
  const { availability, openGuide } = useToolchains();
  const { createNotebook, busy } = useHome();
  const label = LANGUAGE_LABELS[language];
  const installed = availability[language].available;

  return (
    <button
      type="button"
      disabled={installed && busy}
      aria-label={installed ? `New ${label} notebook` : `${label} is not installed. Open install guide`}
      data-installed={installed}
      onClick={() => (installed ? void createNotebook(language) : openGuide(language))}
      className={`flex min-w-0 flex-col items-start gap-2 border-t-[3px] bg-sheet px-3 pt-3 pb-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${
        installed ? "border-t-ink text-ink hover:border-t-accent hover:bg-well" : "border-t-rule text-graphite hover:bg-well"
      }`}
    >
      <LanguageStamp language={language} className="text-xl" />
      <span className={`font-mono text-[10px] uppercase tracking-wider ${installed ? "text-graphite" : "text-warn"}`}>
        {installed ? "New notebook" : "Not installed"}
      </span>
    </button>
  );
}
