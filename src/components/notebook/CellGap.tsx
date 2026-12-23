import Button from "@/components/common/buttons/Button";
import { useNotebook } from "@/context/NotebookContext";

/** Hover strip above a cell with "+ Code" / "+ Markdown" buttons that insert a new cell right there. */
export default function CellGap({ beforeId, position }: { beforeId: string; position: number }) {
  const { addCellAbove } = useNotebook();
  const pill = "bg-canvas px-2.5 py-1 text-xs";
  return (
    <div data-testid="cell-gap" className="group/gap relative h-5 sm:ml-12">
      <div className="absolute inset-x-0 top-1/2 z-10 flex -translate-y-1/2 items-center justify-center opacity-0 transition-opacity group-hover/gap:opacity-100 group-focus-within/gap:opacity-100 [@media(hover:none)]:opacity-70">
        <span aria-hidden className="absolute inset-x-0 h-px bg-accent/40" />
        <span className="relative flex gap-2">
          <Button tabIndex={-1} aria-label={`Insert code before cell ${position}`} onClick={() => addCellAbove("code", beforeId)} className={pill}>
            + Code
          </Button>
          <Button tabIndex={-1} aria-label={`Insert Markdown before cell ${position}`} onClick={() => addCellAbove("markdown", beforeId)} className={pill}>
            + Markdown
          </Button>
        </span>
      </div>
    </div>
  );
}
