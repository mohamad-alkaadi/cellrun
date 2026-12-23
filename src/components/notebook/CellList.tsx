import { Fragment } from "react";
import { useNotebook } from "@/context/NotebookContext";
import CellGap from "./CellGap";
import CellItem from "./CellItem";

/** Ordered list of notebook cells, with a hover insert strip above each one. */
export default function CellList() {
  const { cells } = useNotebook();
  if (cells.length === 0) return <p className="text-graphite">No cells yet. Add one below.</p>;
  return (
    <div>
      {cells.map((cell, index) => (
        <Fragment key={cell.id}>
          <CellGap beforeId={cell.id} position={index + 1} />
          <CellItem cell={cell} index={index} />
        </Fragment>
      ))}
    </div>
  );
}
