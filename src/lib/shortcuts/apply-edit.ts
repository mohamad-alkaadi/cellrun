import type { TextEdit } from "./text-edit";

/**
 * Writes an edit into a textarea and restores the selection (no React re-render needed first).
 * @param textarea - Target element.
 * @param edit - New text and selection range.
 */
export function applyTextEdit(textarea: HTMLTextAreaElement, edit: TextEdit): void {
  textarea.value = edit.text;
  textarea.setSelectionRange(edit.start, edit.end);
}
