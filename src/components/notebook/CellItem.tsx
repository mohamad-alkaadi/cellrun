import { useExecution } from "@/context/ExecutionContext";
import { useShortcuts } from "@/context/ShortcutContext";
import { cellStatus } from "@/lib/notebook/cell-status";
import type { Cell } from "@/lib/notebook/types";
import CodeCell from "./CodeCell";
import MarkdownCell from "./MarkdownCell";

/** One notebook sheet: monospace index in the margin, a status rail on the left edge of the body. */
export default function CellItem({ cell, index }: { cell: Cell; index: number }) {
  const { cellRef, setActiveId } = useShortcuts();
  const { outputs, busyId } = useExecution();
  const status = cellStatus(outputs[cell.id], busyId === cell.id);
  return (
    <section
      data-testid="cell"
      data-cell-id={cell.id}
      data-status={status}
      tabIndex={-1}
      ref={cellRef(cell.id)}
      onFocus={() => setActiveId(cell.id)}
      className="group grid min-w-0 grid-cols-1 gap-x-3 outline-none sm:grid-cols-[2.25rem_minmax(0,1fr)]"
    >
      <span aria-hidden className="pt-2 font-mono text-xs font-bold text-graphite tabular group-focus-within:text-accent sm:pt-3 sm:text-right">
        {String(index + 1).padStart(2, "0")}
      </span>
      <div
        className="min-w-0 space-y-2 border border-rule border-l-[3px] border-l-rule bg-sheet p-3 group-focus:ring-2 group-focus:ring-accent group-focus-within:ring-1 group-focus-within:ring-accent/60 group-data-[status=fail]:border-l-err group-data-[status=pass]:border-l-ok group-data-[status=running]:border-l-run sm:p-4"
      >
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-graphite">{cell.type}</p>
        {cell.type === "code" ? <CodeCell cell={cell} /> : <MarkdownCell cell={cell} />}
      </div>
    </section>
  );
}
