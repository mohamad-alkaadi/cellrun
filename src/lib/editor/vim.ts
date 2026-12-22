import type { Extension } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";
import { getCM, vim } from "@replit/codemirror-vim";

/** Modes shown in the pill. */
export type VimMode = "normal" | "insert" | "visual" | "replace";

interface VimState {
  insertMode?: boolean;
  visualMode?: boolean;
}

/**
 * Vim extension, or nothing when Vim is off.
 * @param on - Whether Vim keybindings are enabled.
 * @returns An extension to place in a compartment.
 */
export function vimExtension(on: boolean): Extension {
  return on ? vim() : [];
}

/**
 * Reads the live Vim mode of an editor.
 * @param view - Editor view.
 * @returns The mode, or null when Vim is not active.
 */
export function currentVimMode(view: EditorView): VimMode | null {
  const state = (getCM(view) as { state?: { vim?: VimState } } | null)?.state?.vim;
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
