import { useState, type KeyboardEvent } from "react";
import Button from "@/components/common/buttons/Button";
import CodeTextArea from "@/components/common/editors/CodeTextArea";
import { useNotebook } from "@/context/NotebookContext";
import { useShortcuts } from "@/context/ShortcutContext";
import { rendersMarkdown } from "@/context/shortcut-handlers";
import type { Cell } from "@/lib/notebook/types";
import CellControls from "./CellControls";
import MarkdownView from "./MarkdownView";

/** Markdown cell that toggles between editing and a safe rendered view. */
export default function MarkdownCell({ cell }: { cell: Cell }) {
  const { editCell } = useNotebook();
  const { editorRef, onEditorKeyDown } = useShortcuts();
  const [editing, setEditing] = useState(cell.source === "");

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    onEditorKeyDown(event);
    if (rendersMarkdown(event)) setEditing(false);
  };

  return (
    <div className="space-y-2">
      {editing ? (
        <CodeTextArea
          aria-label="Markdown cell"
          value={cell.source}
          onChange={(e) => editCell(cell.id, e.target.value)}
          ref={editorRef(cell.id)}
          onKeyDown={handleKeyDown}
        />
      ) : (
        <MarkdownView source={cell.source} />
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button data-cell-edit onClick={() => setEditing((prev) => !prev)}>{editing ? "Render" : "Edit"}</Button>
        <CellControls cellId={cell.id} />
      </div>
    </div>
  );
}
