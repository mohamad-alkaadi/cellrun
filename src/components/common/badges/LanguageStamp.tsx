import type { Language } from "@/lib/runners/types";
import { LANGUAGE_LABELS, LANGUAGE_STAMPS } from "@/lib/toolchains/status";

/** Stamped specimen mark such as `[GO]`; the full language name stays available to screen readers. */
export default function LanguageStamp({ language, className = "" }: { language: Language; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center font-mono text-xs font-bold tracking-wider tabular ${className}`}>
      <span aria-hidden>[{LANGUAGE_STAMPS[language]}]</span>
      <span className="sr-only">{LANGUAGE_LABELS[language]}</span>
    </span>
  );
}
