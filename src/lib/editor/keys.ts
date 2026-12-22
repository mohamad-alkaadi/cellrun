import { acceptCompletion, closeCompletion, completionStatus } from "@codemirror/autocomplete";
import { copyLineDown, indentLess, indentMore, moveLineDown, moveLineUp, toggleLineComment } from "@codemirror/commands";
import { indentUnit } from "@codemirror/language";
import { Prec, type Extension } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { CHORD_KEYS, isChordActive, isChordStart } from "../shortcuts/chord";
import { matchEditorKey, matchShortcut } from "../shortcuts/bindings";
import { isModifierKey } from "../shortcuts/keys";
import { currentVimMode, hasPendingVimInput } from "./vim";

/** Callbacks the key layer needs from the host component. */
export interface KeyHooks {
  onEscape: () => void;
}

/** Tab with a bare caret inserts one indent unit; with a selection it indents the lines. */
function insertIndent(view: EditorView): boolean {
  if (!view.state.selection.main.empty) return indentMore(view);
  view.dispatch(view.state.replaceSelection(view.state.facet(indentUnit)));
  return true;
}

function editorAction(e: KeyboardEvent, view: EditorView): boolean {
  const vimMode = currentVimMode(view);
  const action = matchEditorKey(e);
  if (action === "comment") return toggleLineComment(view);
  if (action === "escape") return false;
  if (!action || (vimMode !== null && vimMode !== "insert")) return false;
  if (completionStatus(view.state) === "active" && !e.shiftKey && acceptCompletion(view)) return true;
  return action === "indent" ? insertIndent(view) : indentLess(view);
}

function escapeAction(e: KeyboardEvent, view: EditorView, hooks: KeyHooks): boolean {
  if (matchEditorKey(e) !== "escape") return false;
  const mode = currentVimMode(view);
  closeCompletion(view); // an open popup never costs an extra Esc
  if (mode !== null && (mode !== "normal" || hasPendingVimInput(view))) return false; // Vim cancels first
  hooks.onEscape();
  return true;
}

/** Keeps Ctrl+M chords away from the editor and from Vim; the notebook root performs the command. */
function chordGuard(): (e: KeyboardEvent) => boolean {
  let since: number | null = null;
  return (e) => {
    if (isChordStart(e)) return ((since = Date.now()), true);
    if (!isChordActive(since, Date.now()) || isModifierKey(e.key)) return false;
    since = null;
    return !e.ctrlKey && !e.altKey && !e.metaKey && e.key.toLowerCase() in CHORD_KEYS;
  };
}

/**
 * High-priority keys: CellRun's notebook shortcuts win over CodeMirror and Vim defaults,
 * Tab/Shift+Tab/Ctrl+/ edit text, and Esc leaves the editor (after Vim's own Esc handling).
 * @param hooks - Host callbacks.
 * @returns The extension.
 */
export function notebookKeys(hooks: KeyHooks): Extension {
  const chord = chordGuard();
  return Prec.highest(
    EditorView.domEventHandlers({
      keydown(e, view) {
        if (chord(e) || matchShortcut(e, "edit") !== null) return true;
        return escapeAction(e, view, hooks) || editorAction(e, view);
      },
    }),
  );
}

/**
 * Line duplicate/move keys (Alt+Shift+Down, Ctrl+Shift+Down/Up). Highest precedence, so CodeMirror's
 * defaults and Vim bindings never swallow them; each command is a single undoable transaction.
 * @returns The extension.
 */
export function lineEditKeys(): Extension {
  return Prec.highest(
    keymap.of([
      { key: "Shift-Alt-ArrowDown", run: copyLineDown, preventDefault: true },
      { key: "Ctrl-Shift-ArrowDown", run: moveLineDown, preventDefault: true },
      { key: "Ctrl-Shift-ArrowUp", run: moveLineUp, preventDefault: true },
    ]),
  );
}
