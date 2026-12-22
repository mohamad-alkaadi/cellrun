import { EditorState, type Extension } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";
import { getCM, vim } from "@replit/codemirror-vim";
import { installVimEx } from "./vim-ex";

/** Modes shown in the pill. */
export type VimMode = "normal" | "insert" | "visual" | "replace";

interface VimInput {
  keyBuffer: unknown[];
  prefixRepeat: unknown[];
  motionRepeat: unknown[];
  operator: unknown;
  registerName?: string;
}

interface VimState {
  insertMode?: boolean;
  visualMode?: boolean;
  inputState?: VimInput;
}

const stateOf = (view: EditorView): VimState | undefined => (getCM(view) as { state?: { vim?: VimState } } | null)?.state?.vim;

/**
 * Vim extension, or nothing when Vim is off. Visual Block (Ctrl+v) edits several lines at once, so it
 * needs multiple selections (a facet where any `true` wins over the editor-wide `false`).
 * @param on - Whether Vim keybindings are enabled.
 * @returns An extension to place in a compartment.
 */
export function vimExtension(on: boolean): Extension {
  if (!on) return [];
  installVimEx();
  return [vim(), EditorState.allowMultipleSelections.of(true)];
}

/**
 * Reads the live Vim mode of an editor.
 * @param view - Editor view.
 * @returns The mode, or null when Vim is not active.
 */
export function currentVimMode(view: EditorView): VimMode | null {
  const state = stateOf(view);
  if (!state) return null;
  if (state.insertMode) return "insert";
  return state.visualMode ? "visual" : "normal";
}

/**
 * Subscribes to Vim mode changes of an editor.
 * @param view - Editor view with Vim enabled.
 * @param listener - Called with the new mode.
 * @returns An unsubscribe function.
 */
export function watchVimMode(view: EditorView, listener: (mode: VimMode) => void): () => void {
  const cm = getCM(view) as { on: (e: string, f: (m: { mode: string }) => void) => void; off: (e: string, f: (m: { mode: string }) => void) => void } | null;
  if (!cm) return () => {};
  const handler = (m: { mode: string }) => listener((m.mode === "replace" ? "replace" : m.mode) as VimMode);
  cm.on("vim-mode-change", handler);
  return () => cm.off("vim-mode-change", handler);
}

/**
 * Tells whether Vim is part-way through a command (`d`, `3`, `"`, `g` ... waiting for more keys).
 * Esc must cancel that before it is allowed to leave the editor.
 * @param view - Editor view.
 * @returns True when an operator, count, register or key prefix is pending.
 */
export function hasPendingVimInput(view: EditorView): boolean {
  const input = stateOf(view)?.inputState;
  if (!input) return false;
  const counts = input.prefixRepeat.length + input.motionRepeat.length + input.keyBuffer.length;
  return counts > 0 || !!input.operator || input.registerName !== undefined;
}
