import type { ChangeEvent } from "react";
import Link from "next/link";
import Button from "@/components/common/buttons/Button";
import { useExecution } from "@/context/ExecutionContext";
import { useNotebook } from "@/context/NotebookContext";
import { useProject } from "@/context/ProjectContext";
import { safeFileName } from "@/lib/home/recents";

/** Save, Save copy, Export .json (download) and Import .json controls with error display. */
export default function FileMenu() {
  const { exportNotebook, loadNotebook, fileError } = useNotebook();
  const { persisted, title, save, saveCopy, copy } = useProject();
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
      {persisted && <Button onClick={() => void saveCopy()}>Save copy</Button>}
      <Button onClick={() => exportNotebook(persisted ? safeFileName(title) : undefined)}>Export .json</Button>
      <label className="cursor-pointer rounded-md bg-white px-3 py-1.5 text-sm font-medium text-slate-800 ring-1 ring-slate-300 focus-within:ring-2 focus-within:ring-indigo-500 hover:bg-slate-100">
        Import .json
        <input type="file" accept="application/json,.json" aria-label="Import .json" className="sr-only" onChange={handleFile} />
      </label>
      {copy && (
        <p role="status" className="text-sm text-emerald-800">
          Copy saved. <Link href={`/notebook/${copy.id}`} className="underline">Open copy</Link>
        </p>
      )}
      {fileError && <p role="alert" className="text-sm text-red-700">{fileError}</p>}
    </div>
  );
}
