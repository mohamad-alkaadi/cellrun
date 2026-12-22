import type { ChangeEvent } from "react";
import Button from "@/components/common/buttons/Button";
import { useExecution } from "@/context/ExecutionContext";
import { useNotebook } from "@/context/NotebookContext";
import { useProject } from "@/context/ProjectContext";
import { safeFileName } from "@/lib/home/recents";

/** Save, Export .json (download) and Import .json controls with error display. */
export default function FileMenu() {
  const { exportNotebook, loadNotebook, fileError } = useNotebook();
  const { persisted, title, save } = useProject();
  const { clearOutputs } = useExecution();

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (file && (await loadNotebook(file))) clearOutputs();
    input.value = "";
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {persisted && <Button onClick={() => void save()}>Save</Button>}
      <Button onClick={() => exportNotebook(persisted ? safeFileName(title) : undefined)}>Export .json</Button>
      <label className="cursor-pointer rounded-[2px] border border-rule bg-sheet px-3 py-1.5 text-[13px] font-medium leading-none text-ink shadow-[inset_0_-2px_0_var(--c-rule)] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent hover:bg-well">
        Import .json
        <input type="file" accept="application/json,.json" aria-label="Import .json" className="sr-only" onChange={handleFile} />
      </label>
      {fileError && <p role="alert" className="text-sm text-err">{fileError}</p>}
    </div>
  );
}
