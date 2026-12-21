import { useNotebook } from "@/context/NotebookContext";
import CellItem from "./CellItem";

/** Ordered list of notebook cells. */
export default function CellList() {
  const { cells } = useNotebook();
  if (cells.length === 0) return <p className="text-slate-500">No cells yet. Add one below.</p>;
  return (
    <div className="space-y-4">
      {cells.map((cell) => (
        <CellItem key={cell.id} cell={cell} />
      ))}
    </div>
  );
}
