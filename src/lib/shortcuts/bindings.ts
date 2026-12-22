import { isPlainKey, type KeyLike } from "./keys";

/** Notebook-level actions triggered by a single key combination. */
export type ShortcutAction =
  | "runAdvance"
  | "runStay"
  | "runInsert"
  | "runAll"
  | "runBefore"
  | "runAfter"
  | "save"
  | "focusEditor"
  | "prevCell"
  | "nextCell";

/** Text-editing actions handled inside a cell textarea. */
export type EditorAction = "indent" | "outdent" | "comment" | "escape";

/** Line-editing actions handled inside a cell textarea (CodeMirror binds the same keys itself). */
export type LineEditAction = "duplicateDown" | "moveDown" | "moveUp";

/** Whether the focus is inside an editor (edit) or on a cell/root (command). */
export type KeyMode = "edit" | "command";

const CTRL_KEYS: Record<string, ShortcutAction> = {
  Enter: "runStay",
  F9: "runAll",
  F8: "runBefore",
  F10: "runAfter",
  s: "save",
};

const COMMAND_KEYS: Record<string, ShortcutAction> = {
  Enter: "focusEditor",
  ArrowUp: "prevCell",
  ArrowDown: "nextCell",
  k: "prevCell",
  j: "nextCell",
};

/**
 * Maps a key event to a notebook action; unrelated modifier combos return null.
 * @param k - Key event.
 * @param mode - "command" also enables the plain navigation keys.
 * @returns The matched action or null.
 */
export function matchShortcut(k: KeyLike, mode: KeyMode): ShortcutAction | null {
  if (k.metaKey) return null;
  if (k.ctrlKey && !k.altKey && !k.shiftKey) return CTRL_KEYS[k.key.length === 1 ? k.key.toLowerCase() : k.key] ?? null;
  if (k.altKey && !k.ctrlKey && !k.shiftKey) return k.key === "Enter" ? "runInsert" : null;
  if (k.shiftKey && !k.ctrlKey && !k.altKey) return k.key === "Enter" ? "runAdvance" : null;
  return mode === "command" && isPlainKey(k) ? COMMAND_KEYS[k.key] ?? null : null;
}

/**
 * Maps a key event inside a cell textarea to an editing action.
 * @param k - Key event.
 * @returns The matched editor action or null.
 */
export function matchEditorKey(k: KeyLike): EditorAction | null {
  if (k.metaKey || k.altKey) return null;
  if (k.key === "Tab" && !k.ctrlKey) return k.shiftKey ? "outdent" : "indent";
  if (k.key === "/" && k.ctrlKey && !k.shiftKey) return "comment";
  return k.key === "Escape" && isPlainKey(k) ? "escape" : null;
}

/**
 * Tells whether an action runs the focused cell and then moves/inserts focus.
 * @param action - Matched action.
 * @returns True for Shift/Ctrl/Alt+Enter.
 */
export function isRunCellAction(action: ShortcutAction | null): boolean {
  return action === "runAdvance" || action === "runStay" || action === "runInsert";
}

/**
 * Maps Alt+Shift+Down, Ctrl+Shift+Down and Ctrl+Shift+Up to a line-editing action.
 * @param k - Key event.
 * @returns The matched action or null.
 */
export function matchLineEdit(k: KeyLike): LineEditAction | null {
  if (k.metaKey || !k.shiftKey) return null;
  if (k.altKey && !k.ctrlKey) return k.key === "ArrowDown" ? "duplicateDown" : null;
  if (!k.ctrlKey || k.altKey) return null;
  if (k.key === "ArrowDown") return "moveDown";
  return k.key === "ArrowUp" ? "moveUp" : null;
}
