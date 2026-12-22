import { autocompletion, closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import type { Extension } from "@codemirror/state";
import { keymap } from "@codemirror/view";
import type { Language } from "../runners/types";
import { notebookCompletions } from "./completion-source";

/**
 * Auto-closing of brackets and quotes (insert pair, skip over closer, delete pair with Backspace).
 * @param on - Whether auto-close is enabled.
 * @returns An extension for a Compartment (empty when off).
 */
export function bracketsExtension(on: boolean): Extension {
  return on ? [closeBrackets(), keymap.of(closeBracketsKeymap)] : [];
}

/**
 * Notebook-aware fuzzy autocomplete. When off, the popup never opens while typing,
 * but Ctrl+Space (from the completion keymap) still opens it manually.
 * @param on - Whether the popup activates on typing.
 * @param getSources - Returns the current source of every code cell.
 * @param language - Notebook language.
 * @returns An extension for a Compartment.
 */
export function suggestExtension(on: boolean, getSources: () => string[], language: Language): Extension {
  return autocompletion({ override: [notebookCompletions(getSources, language)], icons: false, activateOnTyping: on });
}
