import { useHome } from "@/context/HomeContext";
import { useToolchains } from "@/context/ToolchainContext";
import type { Language } from "@/lib/runners/types";
import { LANGUAGE_LABELS } from "@/lib/toolchains/status";

/** One quick-start card: creates and opens a notebook, or opens the install guide when the toolchain is missing. */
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
      className={`flex min-w-0 flex-col items-start gap-1 rounded-lg p-3 text-left ring-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
        installed ? "bg-slate-900 text-slate-100 ring-slate-700 hover:bg-slate-800" : "bg-slate-900/40 text-slate-500 ring-slate-800 hover:bg-slate-900"
      }`}
    >
      <span className="text-base font-semibold">{label}</span>
      <span className="text-xs">{installed ? "New notebook" : "Not installed"}</span>
    </button>
  );
}
