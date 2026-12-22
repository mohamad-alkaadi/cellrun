import { autocompletion, completionKeymap } from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { indentUnit } from "@codemirror/language";
import { Annotation, Compartment, EditorState, type Extension } from "@codemirror/state";
import { EditorView, drawSelection, keymap, lineNumbers } from "@codemirror/view";
import type { Language } from "../runners/types";
import { notebookCompletions } from "./completion-source";
import { notebookKeys } from "./keys";
import { languageExtension } from "./languages";
import type { EditorPrefs } from "./prefs";
import { cellrunTheme } from "./theme";
import { vimExtension } from "./vim";

/** Host callbacks wired by the React component. */
export interface EditorHooks {
  getSources: () => string[];
  onChange: (text: string) => void;
  onEscape: () => void;
}

/** What an editor is created from. */
export interface EditorInit {
  doc: string;
  language: Language;
  prefs: EditorPrefs;
  hooks: EditorHooks;
  label: string;
}

/** Marks transactions that mirror outside state, so they are never echoed back as user edits. */
const External = Annotation.define<boolean>();

const lines = (on: boolean): Extension => (on ? lineNumbers() : []);

function baseExtensions(init: EditorInit): Extension[] {
  return [
    history(),
    drawSelection(),
    EditorState.allowMultipleSelections.of(false),
    indentUnit.of("  "),
    EditorView.lineWrapping,
    EditorView.contentAttributes.of({ "aria-label": init.label, "aria-multiline": "true", role: "textbox", spellcheck: "false" }),
    keymap.of([...completionKeymap, ...historyKeymap, ...defaultKeymap]),
    languageExtension(init.language),
    cellrunTheme,
  ];
}

/** A mounted editor with the pieces the React layer needs. */
export interface EditorHandle {
  view: EditorView;
  /** Reconfigures Vim and line numbers in place (no remount, content and undo history stay). */
  applyPrefs: (prefs: EditorPrefs) => void;
  /** Replaces the document with outside state, without echoing a change event. */
  syncDoc: (text: string) => void;
}

/**
 * Creates and mounts a CodeMirror editor for one cell.
 * @param parent - Element to mount into.
 * @param init - Document, language, preferences and host callbacks.
 * @returns The handle; call `handle.view.destroy()` to unmount.
 */
export function createEditor(parent: HTMLElement, init: EditorInit): EditorHandle {
  const vimSlot = new Compartment();
  const lineSlot = new Compartment();
  const update = EditorView.updateListener.of((u) => {
    if (u.docChanged && !u.transactions.some((tr) => tr.annotation(External))) init.hooks.onChange(u.state.doc.toString());
  });
  const extensions = [
    notebookKeys(init.hooks),
    autocompletion({ override: [notebookCompletions(init.hooks.getSources, init.language)], icons: false }),
    vimSlot.of(vimExtension(init.prefs.vim)),
    lineSlot.of(lines(init.prefs.lineNumbers)),
    ...baseExtensions(init),
    update,
  ];
  const view = new EditorView({ parent, state: EditorState.create({ doc: init.doc, extensions }) });
  return {
    view,
    applyPrefs: (p) => view.dispatch({ effects: [vimSlot.reconfigure(vimExtension(p.vim)), lineSlot.reconfigure(lines(p.lineNumbers))] }),
    syncDoc: (text) => {
      const doc = view.state.doc;
      if (doc.toString() !== text) view.dispatch({ changes: { from: 0, to: doc.length, insert: text }, annotations: External.of(true) });
    },
  };
}
