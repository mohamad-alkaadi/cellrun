import type { EditorView } from "@codemirror/view";
import { Vim } from "@replit/codemirror-vim";

/** What Vim's save/quit commands need from the notebook. */
export interface VimHost {
  /** Saves the notebook now; resolves true when it was written. */
  save: () => Promise<boolean>;
  /** True while there are edits that are not on disk. */
  isDirty: () => boolean;
  /** Cancels a pending autosave timer. */
  cancelAutosave: () => void;
  /** Leaves the editor for Cell Command mode. */
  leave: () => void;
}

/** The project API that a VimHost is built from. */
export interface VimProject {
  save: () => Promise<boolean>;
  isDirty: () => boolean;
  cancelAutosave: () => void;
}

interface Cm {
  cm6: EditorView;
  openNotification: (template: Node, options: { duration?: number }) => unknown;
}

const hosts = new WeakMap<EditorView, VimHost>();
let installed = false;

/**
 * Builds a host from a (lazily read) project API.
 * @param project - Returns the latest project API on every call.
 * @param leave - Moves focus from the editor to the cell (Command mode).
 * @returns The host.
 */
export function vimHostFrom(project: () => VimProject, leave: () => void): VimHost {
  return { save: () => project().save(), isDirty: () => project().isDirty(), cancelAutosave: () => project().cancelAutosave(), leave };
}

/**
 * Connects an editor view to the notebook for `:w`, `:q`, `:wq`, `:x`, `:qa`, `ZZ` and `ZQ`.
 * @param view - Editor view.
 * @param host - Notebook callbacks.
 */
export function bindVimHost(view: EditorView, host: VimHost): void {
  hosts.set(view, host);
}

function say(cm: Cm, text: string): void {
  const line = document.createElement("span");
  line.textContent = text;
  cm.openNotification(line, { duration: 4000 });
}

async function write(cm: Cm): Promise<boolean> {
  const ok = (await hosts.get(cm.cm6)?.save()) ?? false;
  say(cm, ok ? "Notebook saved" : "E212: Save failed, still in the editor");
  return ok;
}

async function writeQuit(cm: Cm): Promise<void> {
  const host = hosts.get(cm.cm6);
  if (host && (await write(cm))) leaveSoon(host);
}

function quit(cm: Cm, force: boolean): void {
  const host = hosts.get(cm.cm6);
  if (!host) return;
  if (force) {
    host.cancelAutosave();
    say(cm, "Left without saving: autosave cancelled, edits stay in the notebook (Ctrl+S to save)");
  } else if (host.isDirty()) return say(cm, "E37: Unsaved changes. Use :w, :wq or :q!");
  leaveSoon(host); // after Vim has closed its prompt, which would otherwise refocus the editor
}

function leaveSoon(host: VimHost): void {
  setTimeout(host.leave, 0);
}

const bang = (params: { argString?: string }): boolean => (params.argString ?? "").trimStart().startsWith("!");

/**
 * Registers the notebook-aware Ex commands and `ZZ`/`ZQ` once (they are global to the Vim engine;
 * each editor is told apart by its view).
 */
export function installVimEx(): void {
  if (installed) return;
  installed = true;
  Vim.defineEx("write", "w", (cm: Cm) => void write(cm));
  Vim.defineEx("quit", "q", (cm: Cm, p: { argString?: string }) => quit(cm, bang(p)));
  Vim.defineEx("qall", "qa", (cm: Cm, p: { argString?: string }) => quit(cm, bang(p)));
  Vim.defineEx("wq", "wq", (cm: Cm) => void writeQuit(cm));
  Vim.defineEx("xit", "x", (cm: Cm) => void writeQuit(cm));
  Vim.defineAction("cellrunSaveQuit", (cm: Cm) => void writeQuit(cm));
  Vim.defineAction("cellrunQuitNow", (cm: Cm) => quit(cm, true));
  Vim.mapCommand("ZZ", "action", "cellrunSaveQuit", {}, { context: "normal" });
  Vim.mapCommand("ZQ", "action", "cellrunQuitNow", {}, { context: "normal" });
}
