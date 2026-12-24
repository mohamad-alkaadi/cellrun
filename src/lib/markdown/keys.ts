import { indentSelection, outdentSelection } from "../shortcuts/indent";
import type { TextEdit } from "../shortcuts/text-edit";
import { applyFormat, type FormatAction } from "./format";

/** The parts of a key event the Markdown editor looks at. */
export interface MdKey {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
}

const SHORTCUTS: Record<string, FormatAction> = { b: "bold", i: "italic", k: "link", e: "code" };

/**
 * Maps Ctrl/Cmd+B, I, K and E to a formatting action (Shift/Alt combinations are left to the notebook).
 * @param k - Key event.
 * @returns The action, or null.
 */
export function matchFormatKey(k: MdKey): FormatAction | null {
  if (k.altKey || k.shiftKey || !(k.ctrlKey || k.metaKey)) return null;
  return SHORTCUTS[k.key.toLowerCase()] ?? null;
}

const LINE = /^(\s*)(?:(>(?:\s?>)*\s?)|([-*+]|\d+[.)])\s+(\[[ xX]\]\s+)?)?/;

function nextMarker(marker: string): string {
  const n = /^(\d+)([.)])$/.exec(marker);
  return n ? `${parseInt(n[1], 10) + 1}${n[2]}` : marker;
}

/**
 * Smart Enter: keeps the indentation of the current line, continues list items, task items (new box
 * unchecked), numbered lists (next number) and block quotes, and ends the list when the item is empty.
 * @param text - Full text.
 * @param start - Caret offset (selection must be empty, otherwise null is returned).
 * @param end - Selection end.
 * @returns The edit, or null to let the browser insert a plain newline.
 */
export function continueMarkdown(text: string, start: number, end: number): TextEdit | null {
  if (start !== end) return null;
  const from = text.lastIndexOf("\n", start - 1) + 1;
  const line = text.slice(from, start);
  const m = LINE.exec(line);
  if (!m || m[0].length === 0 || start - from < m[0].length) return null;
  if (line.length === m[0].length && (m[2] || m[3])) return { text: text.slice(0, from) + text.slice(start), start: from, end: from };
  const prefix = m[3] ? `${m[1]}${nextMarker(m[3])} ${m[4] ? "[ ] " : ""}` : m[2] ? m[1] + m[2] : m[1];
  const insert = "\n" + prefix;
  return { text: text.slice(0, start) + insert + text.slice(end), start: start + insert.length, end: start + insert.length };
}

/**
 * Tab / Shift+Tab on a list, task or quote line moves the whole line (nesting the item) instead of
 * inserting spaces at the caret.
 * @param text - Full text.
 * @param caret - Caret offset (empty selection).
 * @param outdent - True for Shift+Tab.
 * @returns The edit, or null when the line is not a list line.
 */
export function shiftListLine(text: string, caret: number, outdent: boolean): TextEdit | null {
  const from = text.lastIndexOf("\n", caret - 1) + 1;
  const stop = text.indexOf("\n", caret);
  const to = stop === -1 ? text.length : stop;
  const m = LINE.exec(text.slice(from, to));
  if (!m || !(m[2] || m[3]) || to === from) return null;
  const edit = (outdent ? outdentSelection : indentSelection)(text, from, to);
  const moved = Math.max(caret + edit.text.length - text.length, from);
  return { text: edit.text, start: moved, end: moved };
}

/**
 * Edit produced by a Markdown-specific key in the textarea.
 * @param k - Key event.
 * @param text - Full text.
 * @param start - Selection start.
 * @param end - Selection end.
 * @returns The edit to apply, or null when the key is not handled here.
 */
export function markdownKeyEdit(k: MdKey, text: string, start: number, end: number): TextEdit | null {
  if (k.key === "Tab" && start === end && !k.ctrlKey && !k.metaKey && !k.altKey) return shiftListLine(text, start, k.shiftKey);
  const action = matchFormatKey(k);
  if (action) return applyFormat(action, text, start, end);
  const plainEnter = k.key === "Enter" && !k.ctrlKey && !k.metaKey && !k.altKey && !k.shiftKey;
  return plainEnter ? continueMarkdown(text, start, end) : null;
}
