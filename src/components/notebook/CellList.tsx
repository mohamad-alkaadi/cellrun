import { useNotebook } from "@/context/NotebookContext";
import CellItem from "./CellItem";

/** Ordered list of notebook cells. */
export default function CellList() {
  const { cells } = useNotebook();
  if (cells.length === 0) return <p className="text-graphite">No cells yet. Add one below.</p>;
  return (
    <div className="space-y-5">
      {cells.map((cell, index) => (
        <CellItem key={cell.id} cell={cell} index={index} />
      ))}
    </div>
  );
}
