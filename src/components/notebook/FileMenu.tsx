import type { ChangeEvent } from "react";
import Button from "@/components/common/buttons/Button";
import { useExecution } from "@/context/ExecutionContext";
import { useNotebook } from "@/context/NotebookContext";

/** Save (download .json) and Load (pick .json) controls with error display. */
export default function FileMenu() {
  const { saveNotebook, loadNotebook, fileError } = useNotebook();
  const { clearOutputs } = useExecution();

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (file && (await loadNotebook(file))) clearOutputs();
    input.value = "";
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button onClick={saveNotebook}>Save</Button>
      <label className="cursor-pointer rounded-md bg-white px-3 py-1.5 text-sm font-medium text-slate-800 ring-1 ring-slate-300 focus-within:ring-2 focus-within:ring-indigo-500 hover:bg-slate-100">
        Load
        <input type="file" accept="application/json,.json" aria-label="Load notebook" className="sr-only" onChange={handleFile} />
      </label>
      {fileError && <p role="alert" className="text-sm text-red-700">{fileError}</p>}
    </div>
  );
}
