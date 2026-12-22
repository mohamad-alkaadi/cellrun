import { completionKeymap } from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { indentUnit } from "@codemirror/language";
import { Annotation, Compartment, EditorState, type Extension, type StateEffect } from "@codemirror/state";
import { EditorView, drawSelection, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from "@codemirror/view";
import type { Language } from "../runners/types";
import { bracketsExtension, suggestExtension } from "./assist";
import { lineEditKeys, notebookKeys } from "./keys";
import { languageExtension } from "./languages";
import type { EditorPrefs } from "./prefs";
import type { Theme } from "../theme/theme";
import { themeExtension } from "./theme";
import { vimExtension } from "./vim";
import { bindVimHost, type VimHost } from "./vim-ex";
import { wrapSelectionInput } from "./wrap-selection";

/** Host callbacks wired by the React component. */
export interface EditorHooks {
  getSources: () => string[];
  onChange: (text: string) => void;
  onEscape: () => void;
  /** Notebook callbacks for Vim `:w`, `:q`, `:wq`, `ZZ` ... (omitted for editors without a notebook). */
  vimHost?: VimHost;
}

/** What an editor is created from. */
export interface EditorInit {
  doc: string;
  language: Language;
  prefs: EditorPrefs;
  theme: Theme;
  hooks: EditorHooks;
  label: string;
}

/** Marks transactions that mirror outside state, so they are never echoed back as user edits. */
const External = Annotation.define<boolean>();

const lines = (on: boolean): Extension => (on ? [lineNumbers(), highlightActiveLineGutter()] : []);

function baseExtensions(init: EditorInit): Extension[] {
  return [
    history(),
    drawSelection(),
    highlightActiveLine(),
    EditorState.allowMultipleSelections.of(false),
    indentUnit.of("  "),
    EditorView.lineWrapping,
    EditorView.contentAttributes.of({ "aria-label": init.label, "aria-multiline": "true", role: "textbox", spellcheck: "false" }),
    keymap.of([...completionKeymap, ...historyKeymap, ...defaultKeymap]),
    languageExtension(init.language),
  ];
}

/** A mounted editor with the pieces the React layer needs. */
export interface EditorHandle {
  view: EditorView;
  /** Reconfigures Vim, line numbers, auto-close and suggestions in place (no remount, content and undo history stay). */
  applyPrefs: (prefs: EditorPrefs) => void;
  /** Swaps the light/dark theme in place (no remount, content, cursor and undo history stay). */
  applyTheme: (theme: Theme) => void;
  /** Replaces the document with outside state, without echoing a change event. */
  syncDoc: (text: string) => void;
}

interface Slots {
  vim: Compartment;
  line: Compartment;
  theme: Compartment;
  brackets: Compartment;
  suggest: Compartment;
}

function prefEffects(slots: Slots, p: EditorPrefs, init: EditorInit): StateEffect<unknown>[] {
  return [
    slots.vim.reconfigure(vimExtension(p.vim)),
    slots.line.reconfigure(lines(p.lineNumbers)),
    slots.brackets.reconfigure(bracketsExtension(p.autoCloseBrackets)),
    slots.suggest.reconfigure(suggestExtension(p.suggestions, init.hooks.getSources, init.language)),
  ];
}

function changeListener(init: EditorInit): Extension {
  return EditorView.updateListener.of((u) => {
    if (u.docChanged && !u.transactions.some((tr) => tr.annotation(External))) init.hooks.onChange(u.state.doc.toString());
  });
}

function buildExtensions(init: EditorInit, slots: Slots): Extension[] {
  return [
    notebookKeys(init.hooks),
    lineEditKeys(),
    wrapSelectionInput(),
    slots.brackets.of(bracketsExtension(init.prefs.autoCloseBrackets)),
    slots.suggest.of(suggestExtension(init.prefs.suggestions, init.hooks.getSources, init.language)),
    slots.vim.of(vimExtension(init.prefs.vim)),
    slots.line.of(lines(init.prefs.lineNumbers)),
    slots.theme.of(themeExtension(init.theme)),
    ...baseExtensions(init),
    changeListener(init),
  ];
}

/**
 * Creates and mounts a CodeMirror editor for one cell.
 * @param parent - Element to mount into.
 * @param init - Document, language, preferences and host callbacks.
 * @returns The handle; call `handle.view.destroy()` to unmount.
 */
export function createEditor(parent: HTMLElement, init: EditorInit): EditorHandle {
  const slots = { vim: new Compartment(), line: new Compartment(), theme: new Compartment(), brackets: new Compartment(), suggest: new Compartment() };
  const state = EditorState.create({ doc: init.doc, extensions: buildExtensions(init, slots) });
  const view = new EditorView({ parent, state });
  if (init.hooks.vimHost) bindVimHost(view, init.hooks.vimHost);
  return {
    view,
    applyPrefs: (p) => view.dispatch({ effects: prefEffects(slots, p, init) }),
    applyTheme: (theme) => view.dispatch({ effects: slots.theme.reconfigure(themeExtension(theme)) }),
    syncDoc: (text) => {
      const doc = view.state.doc;
      if (doc.toString() !== text) view.dispatch({ changes: { from: 0, to: doc.length, insert: text }, annotations: External.of(true) });
    },
  };
}
