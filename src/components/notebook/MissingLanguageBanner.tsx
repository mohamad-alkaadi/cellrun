import Button from "@/components/common/buttons/Button";
import { useNotebook } from "@/context/NotebookContext";
import { useToolchains } from "@/context/ToolchainContext";
import { LANGUAGE_LABELS } from "@/lib/toolchains/status";

/** Inline notice shown when the notebook's language is not installed; editing and saving still work. */
export default function MissingLanguageBanner() {
  const { language } = useNotebook();
  const { isAvailable, openGuide } = useToolchains();
  if (isAvailable(language)) return null;
  return (
    <div role="status" className="flex flex-col gap-2 border-b border-rule border-l-[3px] border-l-run bg-sheet p-3 text-sm text-ink sm:px-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="min-w-0 break-words">
        {LANGUAGE_LABELS[language]} is not installed on this machine, so running is disabled. You can still edit and save this notebook.
      </p>
      <Button onClick={() => openGuide(language)}>Open install guide</Button>
    </div>
  );
}
