import Button from "@/components/common/buttons/Button";
import { useNotebook } from "@/context/NotebookContext";

/** Move up/down and delete buttons for one cell; revealed on hover or focus (always shown on touch screens). */
export default function CellControls({ cellId }: { cellId: string }) {
  const { shiftCell, deleteCell } = useNotebook();
  return (
    <div className="flex flex-wrap gap-1 opacity-0 transition-opacity focus-within:opacity-100 group-focus:opacity-100 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
      <Button variant="ghost" className="px-2 py-1 text-xs" aria-label="Move cell up" onClick={() => shiftCell(cellId, -1)}>↑</Button>
      <Button variant="ghost" className="px-2 py-1 text-xs" aria-label="Move cell down" onClick={() => shiftCell(cellId, 1)}>↓</Button>
      <Button variant="danger" className="px-2 py-1 text-xs" aria-label="Delete cell" onClick={() => deleteCell(cellId)}>Delete</Button>
    </div>
  );
}
