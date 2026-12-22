import type { ChangeEvent } from "react";
import { useHome } from "@/context/HomeContext";

/** "Import notebook" pill: picks a .json file, validates and saves it into the workspace, then opens it. */
export default function ImportButton() {
  const { importFile, busy } = useHome();
  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    input.value = "";
    if (file) await importFile(file);
  };
  return (
    <label className="cursor-pointer rounded-full bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 ring-1 ring-slate-700 focus-within:ring-2 focus-within:ring-indigo-400 hover:bg-slate-700">
      Import notebook
      <input type="file" accept="application/json,.json" aria-label="Import notebook file" disabled={busy} className="sr-only" onChange={handleFile} />
    </label>
  );
}
