import { useToolchains } from "@/context/ToolchainContext";
import type { Language } from "@/lib/runners/types";
import { LANGUAGE_LABELS } from "@/lib/toolchains/status";

/** One line of the toolchain panel: installed version, or a Set up link for a missing tool. */
export default function ToolchainRow({ language }: { language: Language }) {
  const { availability, openGuide } = useToolchains();
  const entry = availability[language];
  return (
    <li className="flex items-center justify-between gap-3 text-sm">
      <span className="font-medium text-slate-100">{LANGUAGE_LABELS[language]}</span>
      {entry.available ? (
        <span className="min-w-0 truncate text-emerald-300">{entry.versionLabel ?? "Installed"}</span>
      ) : (
        <button type="button" onClick={() => openGuide(language)} className="shrink-0 text-amber-300 underline focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400">
          Set up {LANGUAGE_LABELS[language]}
        </button>
      )}
    </li>
  );
}
