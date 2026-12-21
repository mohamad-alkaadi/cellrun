import { lineRange, transformLines, type LineResult, type TextEdit } from "./text-edit";

/** Line-comment marker shared by C, C++, Go, Rust, C#, JavaScript and TypeScript. */
export const LINE_COMMENT = "//";

const COMMENTED = /^\s*\/\//;
const indentOf = (line: string): number => line.length - line.trimStart().length;

function addComment(line: string, col: number, skipBlank: boolean): LineResult {
  if (skipBlank && line.trim() === "") return { line, at: 0, delta: 0 };
  const marker = `${LINE_COMMENT} `;
  return { line: line.slice(0, col) + marker + line.slice(col), at: col, delta: marker.length };
}

function removeComment(line: string): LineResult {
  const match = /^(\s*)\/\/ ?/.exec(line);
  if (!match) return { line, at: 0, delta: 0 };
  return { line: match[1] + line.slice(match[0].length), at: match[1].length, delta: match[1].length - match[0].length };
}

/**
 * Toggles `//` comments on the current line or all selected lines.
 * Uncomments when every non-blank line is already commented; otherwise comments at the shallowest indent.
 * @param text - Full text.
 * @param start - Selection start.
 * @param end - Selection end.
 * @returns New text and selection.
 */
export function toggleLineComment(text: string, start: number, end: number): TextEdit {
  const { from, to } = lineRange(text, start, end);
  const lines = text.slice(from, to).split("\n");
  const code = lines.filter((line) => line.trim() !== "");
  if (code.length > 0 && code.every((line) => COMMENTED.test(line))) return transformLines(text, start, end, removeComment);
  const col = Math.min(...(code.length > 0 ? code : lines).map(indentOf));
  return transformLines(text, start, end, (line) => addComment(line, col, code.length > 0));
}
