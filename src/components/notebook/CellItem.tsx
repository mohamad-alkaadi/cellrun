import type { Cell } from "@/lib/notebook/types";
import CodeCell from "./CodeCell";
import MarkdownCell from "./MarkdownCell";

/** Card wrapper that picks the right editor for a cell type. */
export default function CellItem({ cell }: { cell: Cell }) {
  return (
    <section data-testid="cell" className="min-w-0 rounded-lg border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{cell.type}</p>
      {cell.type === "code" ? <CodeCell cell={cell} /> : <MarkdownCell cell={cell} />}
    </section>
  );
}
