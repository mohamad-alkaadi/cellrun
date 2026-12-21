import Button from "@/components/common/buttons/Button";
import { useNotebook } from "@/context/NotebookContext";

/** Move up/down and delete buttons for one cell. */
export default function CellControls({ cellId }: { cellId: string }) {
  const { shiftCell, deleteCell } = useNotebook();
  return (
    <div className="flex flex-wrap gap-1">
      <Button aria-label="Move cell up" onClick={() => shiftCell(cellId, -1)}>↑</Button>
      <Button aria-label="Move cell down" onClick={() => shiftCell(cellId, 1)}>↓</Button>
      <Button variant="danger" aria-label="Delete cell" onClick={() => deleteCell(cellId)}>Delete</Button>
    </div>
  );
}
