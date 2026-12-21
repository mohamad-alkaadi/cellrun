import type { KeyboardEvent } from "react";
import Button from "@/components/common/buttons/Button";
import CodeTextArea from "@/components/common/editors/CodeTextArea";
import { useExecution } from "@/context/ExecutionContext";
import { useNotebook } from "@/context/NotebookContext";
import type { Cell } from "@/lib/notebook/types";
import CellControls from "./CellControls";
import OutputPanel from "./OutputPanel";

/** Editable code cell with Run button and Shift+Enter shortcut. */
export default function CodeCell({ cell }: { cell: Cell }) {
  const { editCell } = useNotebook();
  const { runCell, busyId } = useExecution();

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || !event.shiftKey) return;
    event.preventDefault();
    void runCell(cell.id);
  };

  return (
    <div className="space-y-2">
      <CodeTextArea
        aria-label="Code cell"
        value={cell.source}
        onChange={(e) => editCell(cell.id, e.target.value)}
        onKeyDown={handleKeyDown}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="primary" disabled={busyId !== null} onClick={() => void runCell(cell.id)}>
          Run
        </Button>
        <CellControls cellId={cell.id} />
      </div>
      <OutputPanel cellId={cell.id} />
    </div>
  );
}
