import { useState } from "react";
import { useHome } from "@/context/HomeContext";
import { useToolchains } from "@/context/ToolchainContext";
import { LANGUAGES, type Language } from "@/lib/runners/types";
import { LANGUAGE_LABELS, pickInitialLanguage } from "@/lib/toolchains/status";
import PillButton from "./PillButton";

/** "+ New notebook" pill with a compact language picker that defaults to the first installed language. */
export default function NewNotebookMenu() {
  const { availability } = useToolchains();
  const { createNotebook, busy } = useHome();
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState<Language>(() => pickInitialLanguage(availability));

  return (
    <div className="relative">
      <PillButton aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen((v) => !v)}>+ New notebook</PillButton>
      {open && (
        <div
          role="dialog"
          aria-label="New notebook"
          onKeyDown={(event) => event.key === "Escape" && setOpen(false)}
          className="absolute left-0 z-20 mt-2 flex w-72 max-w-[calc(100vw-2rem)] flex-col gap-3 rounded-[2px] border border-ink bg-sheet p-3 shadow-[4px_4px_0_var(--c-rule)]"
        >
          <label className="flex flex-col gap-1 font-mono text-[11px] uppercase tracking-wider text-graphite">
            Language
            <select
              aria-label="New notebook language"
              value={language}
              onChange={(event) => setLanguage(event.target.value as Language)}
              className="rounded-[2px] border border-rule bg-well px-2 py-2 font-sans text-sm normal-case tracking-normal text-ink focus:outline-2 focus:outline-accent"
            >
              {LANGUAGES.map((l) => (
                <option key={l} value={l} disabled={!availability[l].available}>
                  {LANGUAGE_LABELS[l]}{availability[l].available ? "" : " (not installed)"}
                </option>
              ))}
            </select>
          </label>
          <PillButton disabled={busy} variant="primary" onClick={() => void createNotebook(language)}>
            Create notebook
          </PillButton>
        </div>
      )}
    </div>
  );
}
