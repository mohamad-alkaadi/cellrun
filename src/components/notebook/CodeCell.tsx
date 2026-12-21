import Button from "@/components/common/buttons/Button";
import CodeTextArea from "@/components/common/editors/CodeTextArea";
import { useExecution } from "@/context/ExecutionContext";
import { useNotebook } from "@/context/NotebookContext";
import { useShortcuts } from "@/context/ShortcutContext";
import type { Cell } from "@/lib/notebook/types";
import CellControls from "./CellControls";
import OutputPanel from "./OutputPanel";

/** Editable code cell with a Run button; keyboard shortcuts come from the shortcut context. */
export default function CodeCell({ cell }: { cell: Cell }) {
  const { editCell } = useNotebook();
  const { runCell, busyId, canRun } = useExecution();
  const { editorRef, onEditorKeyDown } = useShortcuts();

  return (
    <div className="space-y-2">
      <CodeTextArea
        aria-label="Code cell"
        value={cell.source}
        onChange={(e) => editCell(cell.id, e.target.value)}
        ref={editorRef(cell.id)}
        onKeyDown={onEditorKeyDown}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="primary" disabled={busyId !== null || !canRun} onClick={() => void runCell(cell.id)}>
          Run
        </Button>
        <CellControls cellId={cell.id} />
      </div>
      <OutputPanel cellId={cell.id} />
    </div>
  );
}
