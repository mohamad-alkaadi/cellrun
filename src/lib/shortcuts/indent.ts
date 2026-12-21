import { transformLines, type LineResult, type TextEdit } from "./text-edit";

/** One indentation level (two spaces). */
export const INDENT = "  ";

function indentLine(line: string): LineResult {
  if (line === "") return { line, at: 0, delta: 0 };
  return { line: INDENT + line, at: 0, delta: INDENT.length };
}

function outdentLine(line: string): LineResult {
  const removed = /^(\t| {1,2})/.exec(line)?.[0].length ?? 0;
  return { line: line.slice(removed), at: 0, delta: -removed };
}

/**
 * Indents the selected lines by two spaces; a bare caret just inserts two spaces.
 * @param text - Full text.
 * @param start - Selection start.
 * @param end - Selection end.
 * @returns New text and selection.
 */
export function indentSelection(text: string, start: number, end: number): TextEdit {
  if (start === end) {
    return { text: text.slice(0, start) + INDENT + text.slice(end), start: start + INDENT.length, end: end + INDENT.length };
  }
  return transformLines(text, start, end, indentLine);
}

/**
 * Removes up to two leading spaces (or one tab) from every touched line.
 * @param text - Full text.
 * @param start - Selection start.
 * @param end - Selection end.
 * @returns New text and selection.
 */
export function outdentSelection(text: string, start: number, end: number): TextEdit {
  return transformLines(text, start, end, outdentLine);
}
