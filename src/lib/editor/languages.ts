import { cpp } from "@codemirror/lang-cpp";
import { go } from "@codemirror/lang-go";
import { java } from "@codemirror/lang-java";
import { javascript } from "@codemirror/lang-javascript";
import { rust } from "@codemirror/lang-rust";
import { StreamLanguage } from "@codemirror/language";
import { csharp } from "@codemirror/legacy-modes/mode/clike";
import type { Extension } from "@codemirror/state";
import type { Language } from "../runners/types";

const LOADERS: Record<Language, () => Extension> = {
  c: () => cpp(),
  cpp: () => cpp(),
  go: () => go(),
  rust: () => rust(),
  java: () => java(),
  javascript: () => javascript(),
  typescript: () => javascript({ typescript: true }),
  // No official lang-csharp package: the lightweight legacy clike grammar keeps the bundle lean.
  csharp: () => StreamLanguage.define(csharp),
};

/**
 * Syntax-highlighting extension for a notebook language.
 * @param language - Notebook language.
 * @returns A CodeMirror language extension.
 */
export function languageExtension(language: Language): Extension {
  return LOADERS[language]();
}
