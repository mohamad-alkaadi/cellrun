import { useCallback, useRef, useState } from "react";
import { useEditorPrefs } from "@/context/EditorPrefsContext";
import { useNotebook } from "@/context/NotebookContext";
import { useShortcuts } from "@/context/ShortcutContext";
import type { EditorHandle } from "@/lib/editor/create-editor";
import { mountEditor } from "@/lib/editor/mount-editor";
import type { VimMode } from "@/lib/editor/vim";
import type { Cell } from "@/lib/notebook/types";
import VimModePill from "./VimModePill";

/**
 * CodeMirror 6 editor for one code cell. The view is created and destroyed by a stable ref callback
 * (no effects); it stays mounted while the cell is edited, and outside changes are mirrored into it.
 */
export default function CodeEditor({ cell }: { cell: Cell }) {
  const { cells, language, editCell } = useNotebook();
  const { editorRef } = useShortcuts();
  const { prefs, subscribe } = useEditorPrefs();
  const [mode, setMode] = useState<VimMode | null>(null);
  const handle = useRef<EditorHandle | null>(null);
  const emitted = useRef(cell.source);
  const latest = useRef({ cell, cells, language, editCell, editorRef, prefs, subscribe });
  latest.current = { cell, cells, language, editCell, editorRef, prefs, subscribe };
  if (handle.current && cell.source !== emitted.current) {
    emitted.current = cell.source;
    handle.current.syncDoc(cell.source);
  }

  const mount = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const l = latest.current;
    return mountEditor(el, {
      doc: l.cell.source, language: l.language, prefs: l.prefs, label: "Code cell",
      hooks: {
        getSources: () => latest.current.cells.filter((c) => c.type === "code").map((c) => c.source),
        onChange: (text) => ((emitted.current = text), latest.current.editCell(l.cell.id, text)),
        onEscape: () => el.closest<HTMLElement>("[data-cell-id]")?.focus(),
      },
      subscribe: l.subscribe,
      onVimMode: setMode,
      onReady: (h) => ((handle.current = h), l.editorRef(l.cell.id)(h.view.contentDOM)),
    });
  }, []);

  return (
    <div className="relative min-h-20 overflow-hidden rounded-md bg-slate-900 focus-within:ring-2 focus-within:ring-indigo-500">
      <div ref={mount} key={language} />
      {mode && <VimModePill mode={mode} />}
    </div>
  );
}
