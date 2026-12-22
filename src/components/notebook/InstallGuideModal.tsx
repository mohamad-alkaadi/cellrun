import { useState, type KeyboardEvent } from "react";
import Button from "@/components/common/buttons/Button";
import { useToolchains } from "@/context/ToolchainContext";
import { HOSTED_NOTE, type OsId } from "@/lib/toolchains/install-guides";
import { LANGUAGES } from "@/lib/runners/types";
import LanguageGuideCard from "./LanguageGuideCard";
import OsTabs from "./OsTabs";

const focusOnMount = (el: HTMLElement | null) => el?.focus();

/** Toolchain status and install guide; Esc closes it without reaching the notebook shortcuts. */
export default function InstallGuideModal() {
  const { guideOpen, closeGuide, missing, recheck, rechecking, recheckError } = useToolchains();
  const [os, setOs] = useState<OsId>("linux");
  if (!guideOpen) return null;

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    event.stopPropagation();
    if (event.key !== "Escape") return;
    event.preventDefault();
    closeGuide();
  };
  const ordered = [...missing, ...LANGUAGES.filter((l) => !missing.includes(l))];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-scrim p-0 sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Install guide"
        tabIndex={-1}
        ref={focusOnMount}
        onKeyDown={handleKeyDown}
        className="max-h-[90vh] w-full max-w-3xl space-y-4 overflow-y-auto rounded-t-[4px] border border-rule bg-canvas p-4 text-ink outline-none sm:rounded-[2px] sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold tracking-tight">Toolchains ({missing.length} missing)</h2>
          <div className="flex gap-2">
            <Button aria-disabled={rechecking} onClick={() => !rechecking && void recheck()}>
              {rechecking ? "Checking…" : "Re-check toolchains"}
            </Button>
            <Button onClick={closeGuide}>Close</Button>
          </div>
        </div>
        {recheckError && <p role="alert" className="text-sm text-err">{recheckError}</p>}
        <OsTabs value={os} onChange={setOs} />
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {ordered.map((language) => (
            <LanguageGuideCard key={language} language={language} os={os} />
          ))}
        </ul>
        <p className="text-xs text-graphite">{HOSTED_NOTE}</p>
      </div>
    </div>
  );
}
