import { useRef, useState, type KeyboardEvent } from "react";
import Button from "@/components/common/buttons/Button";
import CodeTextArea from "@/components/common/editors/CodeTextArea";
import { useNotebook } from "@/context/NotebookContext";
import { useShortcuts } from "@/context/ShortcutContext";
import { rendersMarkdown } from "@/context/shortcut-handlers";
import { applyFormat, type FormatAction } from "@/lib/markdown/format";
import { markdownKeyEdit } from "@/lib/markdown/keys";
import type { Cell } from "@/lib/notebook/types";
import { applyTextEdit } from "@/lib/shortcuts/apply-edit";
import type { TextEdit } from "@/lib/shortcuts/text-edit";
import CellControls from "./CellControls";
import MarkdownToolbar from "./MarkdownToolbar";
import MarkdownView from "./MarkdownView";

/** Markdown cell: a formatting toolbar and source with a live preview while editing, a rendered view otherwise. */
export default function MarkdownCell({ cell }: { cell: Cell }) {
  const { editCell } = useNotebook();
  const { editorRef, onEditorKeyDown } = useShortcuts();
  const [editing, setEditing] = useState(cell.source === "");
  const area = useRef<HTMLTextAreaElement | null>(null);
  const focusOnMount = useRef(false);

  const commit = (edit: TextEdit) => {
    if (!area.current) return;
    applyTextEdit(area.current, edit);
    editCell(cell.id, edit.text);
    area.current.focus();
  };
  const format = (action: FormatAction) => {
    const a = area.current;
    if (a) commit(applyFormat(action, a.value, a.selectionStart, a.selectionEnd));
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const a = event.currentTarget;
    const edit = event.nativeEvent.isComposing ? null : markdownKeyEdit(event, a.value, a.selectionStart, a.selectionEnd);
    if (edit) return event.preventDefault(), commit(edit);
    onEditorKeyDown(event);
    if (rendersMarkdown(event)) setEditing(false);
  };
  const attach = (el: HTMLTextAreaElement | null) => {
    area.current = el;
    editorRef(cell.id)(el);
    if (el && focusOnMount.current) (focusOnMount.current = false), el.focus();
  };
  const startEditing = () => ((focusOnMount.current = true), setEditing(true));

  return (
    <div className="space-y-2">
      {editing ? (
        <div className="space-y-2">
          <MarkdownToolbar onAction={format} />
          <div className="grid gap-2 lg:grid-cols-2">
            <CodeTextArea aria-label="Markdown cell" value={cell.source} onChange={(e) => editCell(cell.id, e.target.value)} ref={attach} onKeyDown={handleKeyDown} />
            <div role="region" aria-label="Markdown preview" className="min-w-0 rounded-[2px] border border-rule bg-well/40 p-3">
              <MarkdownView source={cell.source} />
            </div>
          </div>
        </div>
      ) : (
        <div onDoubleClick={startEditing} title="Double-click to edit">
          <MarkdownView source={cell.source} />
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button data-cell-edit onClick={() => setEditing((prev) => !prev)}>{editing ? "Render" : "Edit"}</Button>
        <CellControls cellId={cell.id} />
      </div>
    </div>
  );
}
