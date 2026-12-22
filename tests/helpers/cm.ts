import { EditorView } from "@codemirror/view";
import { act } from "@testing-library/react";

const viewOf = (el: Element): EditorView => {
  const view = EditorView.findFromDOM(el as HTMLElement);
  if (!view) throw new Error("not a CodeMirror editor");
  return view;
};

/** Current document text of a CodeMirror cell editor (the `.cm-content` element). */
export const cmValue = (el: Element): string => viewOf(el).state.doc.toString();

/** Replaces the whole document as if the user typed it (fires the editor's change handler). */
export function cmSet(el: Element, text: string): void {
  const view = viewOf(el);
  act(() => view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text }, selection: { anchor: text.length } }));
}

/** Types plain text at the caret, one character at a time. */
export function cmType(el: Element, text: string): void {
  const view = viewOf(el);
  view.focus();
  for (const ch of text) act(() => view.dispatch(view.state.replaceSelection(ch), { userEvent: "input.type" }));
}

/** Selects a range inside the editor. */
export function cmSelect(el: Element, anchor: number, head: number): void {
  act(() => viewOf(el).dispatch({ selection: { anchor, head } }));
}
