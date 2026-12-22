import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import type { Extension } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { tags as t } from "@lezer/highlight";
import type { Theme } from "../theme/theme";

/** Colour set for one editor theme; every text colour is >= 4.5:1 on its own background. */
interface Palette {
  bg: string; ink: string; gutter: string; gutterActive: string; selection: string; selectionBlur: string; activeLine: string;
  rule: string; accent: string; onAccent: string; tooltip: string; detail: string;
  keyword: string; string: string; number: string; comment: string; fn: string; type: string; operator: string; meta: string;
}

const DARK: Palette = {
  bg: "#171916", ink: "#E8E5DC", gutter: "#8A877D", gutterActive: "#E8E5DC", selection: "#6B5326", selectionBlur: "#4A3D21", activeLine: "rgba(232, 229, 220, 0.05)",
  rule: "#2A2D28", accent: "#E68A38", onAccent: "#111210", tooltip: "#1E201C", detail: "#98958B",
  keyword: "#E68A38", string: "#8FCB9B", number: "#E9C46A", comment: "#8A877D", fn: "#7FB8D8", type: "#D6C6A3", operator: "#B8B5AB", meta: "#E48A82",
};

const LIGHT: Palette = {
  bg: "#FBF9F4", ink: "#191815", gutter: "#6B675D", gutterActive: "#191815", selection: "#EBC76B", selectionBlur: "#EAD9AC", activeLine: "rgba(25, 24, 21, 0.045)",
  rule: "#D5CFC2", accent: "#C8461E", onAccent: "#FFFFFF", tooltip: "#FBF9F4", detail: "#5D5950",
  keyword: "#B23A14", string: "#1F6B4E", number: "#8A5200", comment: "#6B675D", fn: "#1F5F8B", type: "#7A5A1E", operator: "#4A463E", meta: "#A8261E",
};

const MONO = 'ui-monospace, "SF Mono", "JetBrains Mono", "Cascadia Code", Menlo, Consolas, "DejaVu Sans Mono", monospace';

/**
 * Selection colours. CodeMirror's base theme paints `.cm-selectionBackground` through `&dark`/`&light`
 * selectors (one class more specific than anything a user theme can write), so `!important` wins the cascade.
 */
function selectionRules(p: Palette): Record<string, Record<string, string>> {
  return {
    ".cm-selectionBackground": { backgroundColor: `${p.selectionBlur} !important` },
    "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground": { backgroundColor: `${p.selection} !important` },
    ".cm-content ::selection": { backgroundColor: p.selection },
  };
}

/** Bottom panel used by Vim's `:` / `/` prompt and its status messages (themed, clear of the mode pill). */
function panelRules(p: Palette): Record<string, Record<string, string>> {
  return {
    ".cm-panels": { backgroundColor: p.tooltip, color: p.ink, borderTop: `1px solid ${p.rule}` },
    ".cm-vim-panel": { fontFamily: MONO, fontSize: "0.75rem", padding: "0.125rem 0.875rem", paddingRight: "6rem" },
    ".cm-vim-panel input": { color: p.ink, caretColor: p.accent, fontFamily: MONO, flex: "1 1 auto", minWidth: "0" },
  };
}

function chrome(p: Palette, dark: boolean): Extension {
  return EditorView.theme(
    {
      "&": { backgroundColor: p.bg, color: p.ink, fontSize: "0.8125rem" },
      "&.cm-focused": { outline: "none" },
      ".cm-scroller": { fontFamily: MONO, lineHeight: "1.6" },
      ".cm-content": { padding: "0.625rem 0", caretColor: p.accent, minHeight: "4.5rem" },
      ".cm-line": { padding: "0 0.875rem" },
      ".cm-gutterElement": { padding: "0 0.5rem 0 0.625rem" },
      ".cm-activeLine": { backgroundColor: p.activeLine },
      ".cm-gutters": { backgroundColor: p.bg, color: p.gutter, border: "none", borderRight: `1px solid ${p.rule}` },
      ".cm-activeLineGutter": { backgroundColor: p.activeLine, color: p.gutterActive },
      ...selectionRules(p),
      ".cm-cursor": { borderLeftColor: p.accent, borderLeftWidth: "2px" },
      ".cm-fat-cursor": { backgroundColor: `${p.accent} !important`, color: `${p.onAccent} !important` },
      ...panelRules(p),
      ".cm-tooltip": { backgroundColor: p.tooltip, border: `1px solid ${p.rule}`, color: p.ink, borderRadius: "2px" },
      ".cm-tooltip-autocomplete ul": { fontFamily: MONO },
      ".cm-tooltip-autocomplete ul li[aria-selected]": { backgroundColor: p.accent, color: p.onAccent },
      ".cm-tooltip-autocomplete ul li[aria-selected] .cm-completionDetail": { color: p.onAccent },
      ".cm-completionDetail": { color: p.detail, fontStyle: "normal", marginLeft: "0.75em" },
    },
    { dark },
  );
}

function highlight(p: Palette): Extension {
  return syntaxHighlighting(
    HighlightStyle.define([
      { tag: [t.keyword, t.modifier, t.controlKeyword], color: p.keyword, fontWeight: "600" },
      { tag: [t.string, t.special(t.string)], color: p.string },
      { tag: [t.number, t.bool, t.null], color: p.number },
      { tag: [t.comment, t.lineComment, t.blockComment], color: p.comment, fontStyle: "italic" },
      { tag: [t.function(t.variableName), t.function(t.propertyName)], color: p.fn },
      { tag: [t.typeName, t.className, t.namespace], color: p.type },
      { tag: [t.operator, t.punctuation], color: p.operator },
      { tag: [t.meta, t.processingInstruction], color: p.meta },
    ]),
  );
}

/** Dark CodeMirror theme ("anodized graphite bench"): chrome plus the syntax palette. */
export const cellrunDarkTheme: Extension = [chrome(DARK, true), highlight(DARK)];

/** Light CodeMirror theme ("archival lab paper"): chrome plus the syntax palette. */
export const cellrunLightTheme: Extension = [chrome(LIGHT, false), highlight(LIGHT)];

/**
 * Picks the editor theme extension for a colour theme.
 * @param theme - "dark" or "light".
 * @returns The matching extension, suitable for a Compartment.
 */
export function themeExtension(theme: Theme): Extension {
  return theme === "light" ? cellrunLightTheme : cellrunDarkTheme;
}
