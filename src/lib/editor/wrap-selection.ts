import { EditorSelection, Prec, type EditorState, type Extension, type TransactionSpec } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { currentVimMode } from "./vim";

/** Opening delimiter -> closing delimiter for every pair that wraps a selection. */
export const WRAP_PAIRS: Readonly<Record<string, string>> = {
  "(": ")", "{": "}", "[": "]", '"': '"', "'": "'", "`": "`",
};

/**
 * Builds one transaction that wraps every non-empty selection range in a delimiter pair.
 * Inner text stays selected; empty ranges just receive the opening character; one undo step reverts it.
 * @param state - Editor state to read the selection from.
 * @param open - The typed character.
 * @returns A transaction spec, or null when `open` is not a wrap delimiter or nothing is selected.
 */
export function wrapSelectionSpec(state: EditorState, open: string): TransactionSpec | null {
  const close = WRAP_PAIRS[open];
  if (close === undefined || state.selection.ranges.every((r) => r.empty)) return null;
  const change = state.changeByRange((range) => {
    if (range.empty) return { changes: { from: range.from, insert: open }, range: EditorSelection.cursor(range.from + open.length) };
    return {
      changes: [{ from: range.from, insert: open }, { from: range.to, insert: close }],
      range: EditorSelection.range(range.anchor + open.length, range.head + open.length),
    };
  });
  return { ...change, scrollIntoView: true, userEvent: "input.type" };
}

/**
 * Typing an opening delimiter over a selection wraps it instead of replacing it.
 * Independent of the auto-close preference. With Vim on it only acts in Insert mode, so `(`, `{`, `"` ...
 * stay motions and register prefixes in Normal and Visual modes.
 * @returns The extension (highest priority over `closeBrackets`).
 */
export function wrapSelectionInput(): Extension {
  return Prec.highest(
    EditorView.inputHandler.of((view, _from, _to, text) => {
      const mode = currentVimMode(view);
      if (mode !== null && mode !== "insert") return false;
      const spec = wrapSelectionSpec(view.state, text);
      if (!spec) return false;
      view.dispatch(spec);
      return true;
    }),
  );
}
