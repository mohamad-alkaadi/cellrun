import LanguageStamp from "@/components/common/badges/LanguageStamp";
import { useToolchains } from "@/context/ToolchainContext";
import type { Language } from "@/lib/runners/types";
import { LANGUAGE_LABELS } from "@/lib/toolchains/status";

/** One line of the toolchain panel: installed version, or a Set up link for a missing tool. */
export default function ToolchainRow({ language }: { language: Language }) {
  const { availability, openGuide } = useToolchains();
  const entry = availability[language];
  return (
    <li className="flex items-center justify-between gap-3 border-b border-rule py-1.5 text-sm">
      <span className="flex items-center gap-2 font-medium text-ink">
        <LanguageStamp language={language} className="w-10 text-graphite" />
      </span>
      {entry.available ? (
        <span className="min-w-0 truncate font-mono text-xs text-ok tabular">{entry.versionLabel ?? "Installed"}</span>
      ) : (
        <button type="button" onClick={() => openGuide(language)} className="shrink-0 text-warn underline focus-visible:outline-2 focus-visible:outline-accent">
          Set up {LANGUAGE_LABELS[language]}
        </button>
      )}
    </li>
  );
}
