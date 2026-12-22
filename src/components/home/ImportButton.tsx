import type { ChangeEvent } from "react";
import { useHome } from "@/context/HomeContext";

/** "Import notebook" control: picks a .json file, validates and saves it into the workspace, then opens it. */
export default function ImportButton() {
  const { importFile, busy } = useHome();
  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    input.value = "";
    if (file) await importFile(file);
  };
  return (
    <label className="cursor-pointer rounded-[2px] border border-rule bg-sheet px-3.5 py-2 text-[13px] font-medium leading-none text-ink shadow-[inset_0_-2px_0_var(--c-rule)] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent hover:bg-well">
      Import notebook
      <input type="file" accept="application/json,.json" aria-label="Import notebook file" disabled={busy} className="sr-only" onChange={handleFile} />
    </label>
  );
}
