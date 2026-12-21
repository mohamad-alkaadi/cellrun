import { useState, type KeyboardEvent } from "react";
import Button from "@/components/common/buttons/Button";
import CodeTextArea from "@/components/common/editors/CodeTextArea";
import { useNotebook } from "@/context/NotebookContext";
import type { Cell } from "@/lib/notebook/types";
import CellControls from "./CellControls";
import MarkdownView from "./MarkdownView";

/** Markdown cell that toggles between editing and a safe rendered view. */
export default function MarkdownCell({ cell }: { cell: Cell }) {
  const { editCell } = useNotebook();
  const [editing, setEditing] = useState(cell.source === "");

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || !event.shiftKey) return;
    event.preventDefault();
    setEditing(false);
  };

  return (
    <div className="space-y-2">
      {editing ? (
        <CodeTextArea
          aria-label="Markdown cell"
          value={cell.source}
          onChange={(e) => editCell(cell.id, e.target.value)}
          onKeyDown={handleKeyDown}
        />
      ) : (
        <MarkdownView source={cell.source} />
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button onClick={() => setEditing((prev) => !prev)}>{editing ? "Render" : "Edit"}</Button>
        <CellControls cellId={cell.id} />
      </div>
    </div>
  );
}
