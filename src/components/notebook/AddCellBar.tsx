import Button from "@/components/common/buttons/Button";
import { useNotebook } from "@/context/NotebookContext";

/** Buttons (aligned with the cell body, right of the margin rule) to append a code or Markdown cell. */
export default function AddCellBar() {
  const { addCell } = useNotebook();
  return (
    <div className="flex flex-wrap gap-2 sm:pl-12">
      <Button onClick={() => addCell("code")}>+ Code</Button>
      <Button onClick={() => addCell("markdown")}>+ Markdown</Button>
    </div>
  );
}
