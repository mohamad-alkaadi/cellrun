"use client";

import { ExecutionProvider } from "@/context/ExecutionContext";
import { NotebookProvider } from "@/context/NotebookContext";
import { useProject } from "@/context/ProjectContext";
import { ShortcutProvider } from "@/context/ShortcutContext";
import NotebookPage from "./NotebookPage";

/** Mounts the editor for the saved notebook; reloading from disk remounts it with a new key. */
export default function NotebookWorkspace() {
  const { loaded, notifyChange } = useProject();
  return (
    <NotebookProvider key={loaded.version} initialLanguage={loaded.doc.language} initialCells={loaded.doc.cells} onChange={notifyChange}>
      <ExecutionProvider>
        <ShortcutProvider>
          <NotebookPage />
        </ShortcutProvider>
      </ExecutionProvider>
    </NotebookProvider>
  );
}
