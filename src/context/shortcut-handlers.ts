import type { KeyboardEvent } from "react";
import type { Cell } from "@/lib/notebook/types";
import { applyTextEdit } from "@/lib/shortcuts/apply-edit";
import { isRunCellAction, matchEditorKey, matchLineEdit, matchShortcut, type EditorAction, type LineEditAction, type ShortcutAction } from "@/lib/shortcuts/bindings";
import { stepChord, type ChordCommand } from "@/lib/shortcuts/chord";
import { toggleLineComment } from "@/lib/shortcuts/comment";
import { indentSelection, outdentSelection } from "@/lib/shortcuts/indent";
import { duplicateLinesDown, moveLines } from "@/lib/shortcuts/line-edit";
import { neighborId } from "@/lib/shortcuts/navigation";
import type { TextEdit } from "@/lib/shortcuts/text-edit";
import type { useExecution } from "./ExecutionContext";
import type { useNotebook } from "./NotebookContext";

/** Where keyboard focus should land for a cell. */
export type FocusTarget = "editor" | "cell";

/** Everything the key handlers need, assembled by ShortcutProvider on each render. */
export interface ShortcutDeps {
  nb: ReturnType<typeof useNotebook>;
  ex: ReturnType<typeof useExecution>;
  save: () => Promise<unknown>;
  chordSince: number | null;
  helpOpen: boolean;
  activeId: string | null;
  setChordSince: (since: number | null) => void;
  toggleHelp: () => void;
  toggleLineNumbers: () => void;
  focusCell: (id: string, target: FocusTarget) => void;
  queueFocus: (id: string, target: FocusTarget) => void;
}

type ActionFn = (id: string | null, d: ShortcutDeps, target: FocusTarget) => void;

const cellOf = (d: ShortcutDeps, id: string | null): Cell | undefined => d.nb.cells.find((c) => c.id === id);

function runCurrent(id: string | null, d: ShortcutDeps): void {
  if (id && cellOf(d, id)?.type === "code" && !d.ex.busyId) void d.ex.runCell(id);
}

function insertBelowAndFocus(id: string, d: ShortcutDeps, run: boolean): void {
  const newId = run ? d.ex.runAndInsertBelow(id) : d.nb.addCell("code", id);
  d.focusCell(newId, "editor");
}

function runAdvance(id: string | null, d: ShortcutDeps): void {
  if (!id) return;
  runCurrent(id, d);
  const next = neighborId(d.nb.cells, id, 1);
  if (next && next !== id) d.focusCell(next, "editor");
  else insertBelowAndFocus(id, d, false);
}

function runStay(id: string | null, d: ShortcutDeps): void {
  runCurrent(id, d);
  if (id && cellOf(d, id)?.type === "markdown") d.focusCell(id, "cell");
}

function runInsert(id: string | null, d: ShortcutDeps): void {
  if (id && !d.ex.busyId) insertBelowAndFocus(id, d, true);
}

const step = (dir: -1 | 1): ActionFn => (id, d) => {
  const next = neighborId(d.nb.cells, id, dir);
  if (next) d.focusCell(next, "cell");
};

const ACTIONS: Record<ShortcutAction, ActionFn> = {
  runAdvance,
  runStay,
  runInsert,
  runAll: (_id, d) => void d.ex.runAll(),
  runBefore: (id, d) => id && void d.ex.runBefore(id),
  runAfter: (id, d) => id && void d.ex.runAfter(id),
  save: (_id, d) => void d.save(),
  focusEditor: (id, d) => id && d.focusCell(id, "editor"),
  prevCell: step(-1),
  nextCell: step(1),
};

function removeFocused(id: string, d: ShortcutDeps): void {
  const next = neighborId(d.nb.cells, id, 1) ?? neighborId(d.nb.cells, id, -1);
  d.nb.deleteCell(id);
  if (next && next !== id) d.focusCell(next, "cell");
}

const shift = (dir: -1 | 1): ActionFn => (id, d, target) => {
  if (!id) return;
  d.nb.shiftCell(id, dir);
  d.queueFocus(id, target);
};

const convert = (type: "code" | "markdown"): ActionFn => (id, d) => {
  if (!id) return;
  d.nb.convertCell(id, type);
  d.focusCell(id, "cell");
};

const CHORD_ACTIONS: Record<ChordCommand, ActionFn> = {
  insertAbove: (id, d) => id && d.focusCell(d.nb.addCellAbove("code", id), "editor"),
  insertBelow: (id, d) => id && insertBelowAndFocus(id, d, false),
  delete: (id, d) => id && removeFocused(id, d),
  undelete: (_id, d) => {
    const restored = d.nb.restoreCell();
    if (restored) d.focusCell(restored, "cell");
  },
  toMarkdown: convert("markdown"),
  toCode: convert("code"),
  moveUp: shift(-1),
  moveDown: shift(1),
  toggleOutput: (id, d) => id && d.ex.toggleOutput(id),
  toggleHelp: (_id, d) => d.toggleHelp(),
  toggleLineNumbers: (_id, d) => d.toggleLineNumbers(),
};

const isText = (t: EventTarget | null): boolean =>
  t instanceof HTMLTextAreaElement || (t instanceof Element && t.closest(".cm-content") !== null);

function cellIdOf(e: KeyboardEvent<HTMLElement>, d: ShortcutDeps): string | null {
  const el = e.target instanceof Element ? e.target.closest("[data-cell-id]") : null;
  return el?.getAttribute("data-cell-id") ?? d.activeId;
}

function isCommandTarget(e: KeyboardEvent<HTMLElement>): boolean {
  return e.target === e.currentTarget || (e.target instanceof Element && e.target.hasAttribute("data-cell-id"));
}

function handleChord(e: KeyboardEvent<HTMLElement>, id: string | null, d: ShortcutDeps): boolean {
  const result = stepChord(d.chordSince, e, Date.now());
  if (result.since !== d.chordSince) d.setChordSince(result.since);
  if (!result.handled) return false;
  e.preventDefault();
  const allowed = !d.helpOpen || result.command === "toggleHelp";
  if (result.command && allowed) CHORD_ACTIONS[result.command](id, d, isText(e.target) ? "editor" : "cell");
  return true;
}

/**
 * Handles notebook-level keys (chords, run keys, save, command-mode navigation) at the root wrapper.
 * @param e - Keydown event bubbling to the root.
 * @param d - Current handler dependencies.
 */
export function handleRootKey(e: KeyboardEvent<HTMLElement>, d: ShortcutDeps): void {
  const id = cellIdOf(e, d);
  if (handleChord(e, id, d) || d.helpOpen) return;
  const action = matchShortcut(e, isCommandTarget(e) ? "command" : "edit");
  if (!action) return;
  e.preventDefault();
  ACTIONS[action](id, d, isText(e.target) ? "editor" : "cell");
}

const EDITS: Record<Exclude<EditorAction, "escape">, (t: string, s: number, e: number) => TextEdit> = {
  indent: indentSelection,
  outdent: outdentSelection,
  comment: toggleLineComment,
};

const LINE_EDITS: Record<LineEditAction, (t: string, s: number, e: number) => TextEdit | null> = {
  duplicateDown: duplicateLinesDown,
  moveDown: (t, s, e) => moveLines(t, s, e, 1),
  moveUp: (t, s, e) => moveLines(t, s, e, -1),
};

function handleLineEdit(e: KeyboardEvent<HTMLTextAreaElement>, d: ShortcutDeps): boolean {
  const action = matchLineEdit(e);
  if (!action) return false;
  e.preventDefault();
  const area = e.currentTarget;
  const edit = LINE_EDITS[action](area.value, area.selectionStart, area.selectionEnd);
  const id = cellIdOf(e, d);
  if (!edit) return true;
  applyTextEdit(area, edit);
  if (id) d.nb.editCell(id, edit.text);
  return true;
}

/**
 * Handles text-editing keys (Tab, Shift+Tab, Ctrl+/, Esc) on a cell textarea.
 * @param e - Keydown event from the textarea.
 * @param d - Current handler dependencies.
 */
export function handleEditorKey(e: KeyboardEvent<HTMLTextAreaElement>, d: ShortcutDeps): void {
  if (handleLineEdit(e, d)) return;
  const action = matchEditorKey(e);
  if (!action) return;
  e.preventDefault();
  const area = e.currentTarget;
  if (action === "escape") {
    d.setChordSince(null);
    area.closest<HTMLElement>("[data-cell-id]")?.focus();
    return;
  }
  const edit = EDITS[action](area.value, area.selectionStart, area.selectionEnd);
  applyTextEdit(area, edit);
  const id = cellIdOf(e, d);
  if (id) d.nb.editCell(id, edit.text);
}

/**
 * Tells whether a keydown should also render a Markdown cell (Shift/Ctrl/Alt+Enter).
 * @param e - Keydown event.
 * @returns True for the run-cell shortcuts.
 */
export function rendersMarkdown(e: KeyboardEvent<HTMLElement>): boolean {
  return isRunCellAction(matchShortcut(e, "edit"));
}
