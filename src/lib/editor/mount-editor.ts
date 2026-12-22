import { createEditor, type EditorHandle, type EditorInit } from "./create-editor";
import type { Theme } from "../theme/theme";
import type { EditorPrefs } from "./prefs";
import { currentVimMode, watchVimMode, type VimMode } from "./vim";

/** Everything needed to mount an editor and keep it in step with the React layer. */
export interface MountInit extends EditorInit {
  /** Subscribes to preference changes; returns an unsubscribe function. */
  subscribe: (listener: (prefs: EditorPrefs) => void) => () => void;
  /** Subscribes to theme changes; returns an unsubscribe function. */
  subscribeTheme: (listener: (theme: Theme) => void) => () => void;
  /** Reports the Vim mode (null when Vim is off). */
  onVimMode: (mode: VimMode | null) => void;
  /** Receives the handle once the editor exists. */
  onReady: (handle: EditorHandle) => void;
}

/**
 * Mounts an editor and wires preference, theme and Vim-mode subscriptions.
 * @param parent - Element to mount into.
 * @param init - Editor settings and React-layer callbacks.
 * @returns A cleanup function that unsubscribes and destroys the editor.
 */
export function mountEditor(parent: HTMLElement, init: MountInit): () => void {
  const handle = createEditor(parent, init);
  let stopVim = (): void => {};
  const watch = (on: boolean): void => {
    stopVim();
    stopVim = on ? watchVimMode(handle.view, init.onVimMode) : () => {};
    init.onVimMode(on ? (currentVimMode(handle.view) ?? "normal") : null);
  };
  watch(init.prefs.vim);
  const unsubscribe = init.subscribe((prefs) => {
    handle.applyPrefs(prefs);
    watch(prefs.vim);
  });
  const unsubscribeTheme = init.subscribeTheme((theme) => handle.applyTheme(theme));
  init.onReady(handle);
  return () => {
    unsubscribe();
    unsubscribeTheme();
    stopVim();
    handle.view.destroy();
  };
}
