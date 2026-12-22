import Button from "@/components/common/buttons/Button";
import { useExecution } from "@/context/ExecutionContext";
import type { Cell } from "@/lib/notebook/types";
import CellControls from "./CellControls";
import CodeEditor from "./CodeEditor";
import OutputPanel from "./OutputPanel";

/** Editable code cell with a Run button; the CodeMirror editor wires the notebook shortcuts. */
export default function CodeCell({ cell }: { cell: Cell }) {
  const { runCell, busyId, canRun } = useExecution();

  return (
    <div className="space-y-2">
      <CodeEditor cell={cell} />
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
