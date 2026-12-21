import { useShortcuts } from "@/context/ShortcutContext";
import type { Cell } from "@/lib/notebook/types";
import CodeCell from "./CodeCell";
import MarkdownCell from "./MarkdownCell";

/** Card wrapper that picks the right editor for a cell type. */
export default function CellItem({ cell }: { cell: Cell }) {
  const { cellRef, setActiveId } = useShortcuts();
  return (
    <section
      data-testid="cell"
      data-cell-id={cell.id}
      tabIndex={-1}
      ref={cellRef(cell.id)}
      onFocus={() => setActiveId(cell.id)}
      className="min-w-0 rounded-lg border border-slate-200 bg-white p-3 shadow-sm outline-none focus-within:ring-2 focus-within:ring-indigo-300 focus:ring-indigo-600 sm:p-4"
    >
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{cell.type}</p>
      {cell.type === "code" ? <CodeCell cell={cell} /> : <MarkdownCell cell={cell} />}
    </section>
  );
}
