import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import type { Extension } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { tags as t } from "@lezer/highlight";

const view = EditorView.theme(
  {
    "&": { backgroundColor: "#0f172a", color: "#f1f5f9", fontSize: "0.875rem" },
    "&.cm-focused": { outline: "none" },
    ".cm-scroller": { fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", lineHeight: "1.5" },
    ".cm-content": { padding: "0.75rem 0", caretColor: "#f1f5f9", minHeight: "4.5rem" },
    ".cm-line": { padding: "0 0.75rem" },
    ".cm-gutters": { backgroundColor: "#0f172a", color: "#64748b", border: "none" },
    ".cm-selectionBackground, &.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground": { backgroundColor: "#334155" },
    ".cm-cursor": { borderLeftColor: "#f1f5f9" },
    ".cm-fat-cursor": { backgroundColor: "#a5b4fc99 !important", color: "#0f172a" },
    ".cm-tooltip": { backgroundColor: "#1e293b", border: "1px solid #334155", color: "#e2e8f0", borderRadius: "0.375rem" },
    ".cm-tooltip-autocomplete ul li[aria-selected]": { backgroundColor: "#4f46e5", color: "#ffffff" },
    ".cm-completionDetail": { color: "#94a3b8", fontStyle: "normal", marginLeft: "0.75em" },
  },
  { dark: true },
);

const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.modifier, t.controlKeyword], color: "#c4b5fd" },
  { tag: [t.string, t.special(t.string)], color: "#86efac" },
  { tag: [t.number, t.bool, t.null], color: "#fdba74" },
  { tag: [t.comment, t.lineComment, t.blockComment], color: "#64748b", fontStyle: "italic" },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: "#7dd3fc" },
  { tag: [t.typeName, t.className, t.namespace], color: "#fde68a" },
  { tag: [t.operator, t.punctuation], color: "#cbd5e1" },
  { tag: [t.meta, t.processingInstruction], color: "#f9a8d4" },
]);

/** Dark CodeMirror theme matching CellRun's slate/indigo palette, plus the syntax colors. */
export const cellrunTheme: Extension = [view, syntaxHighlighting(highlight)];
