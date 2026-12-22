"use client";

import { EditorPrefsProvider } from "@/context/EditorPrefsContext";
import { ExecutionProvider } from "@/context/ExecutionContext";
import { NotebookProvider } from "@/context/NotebookContext";
import { useProject } from "@/context/ProjectContext";
import { ShortcutProvider } from "@/context/ShortcutContext";
import { DEFAULT_PREFS, type EditorPrefs } from "@/lib/editor/prefs";
import NotebookPage from "./NotebookPage";

/** Mounts the editor for the saved notebook; reloading from disk remounts it with a new key. */
export default function NotebookWorkspace({ editorPrefs = DEFAULT_PREFS }: { editorPrefs?: EditorPrefs }) {
  const { loaded, notifyChange } = useProject();
  return (
    <NotebookProvider key={loaded.version} initialLanguage={loaded.doc.language} initialCells={loaded.doc.cells} onChange={notifyChange}>
      <ExecutionProvider>
        <EditorPrefsProvider initial={editorPrefs}>
          <ShortcutProvider>
            <NotebookPage />
          </ShortcutProvider>
        </EditorPrefsProvider>
      </ExecutionProvider>
    </NotebookProvider>
  );
}
