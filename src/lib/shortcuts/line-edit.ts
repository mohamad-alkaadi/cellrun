import { lineRange, type TextEdit } from "./text-edit";

const lineEnd = (text: string, from: number): number => {
  const stop = text.indexOf("\n", from);
  return stop === -1 ? text.length : stop;
};

/**
 * Duplicates the current line (or every selected line) directly below it.
 * The selection moves onto the duplicated lines.
 * @param text - Full text.
 * @param start - Selection start.
 * @param end - Selection end.
 * @returns New text and selection.
 */
export function duplicateLinesDown(text: string, start: number, end: number): TextEdit {
  const { from, to } = lineRange(text, start, end);
  const block = text.slice(from, to);
  const shift = block.length + 1;
  return { text: `${text.slice(0, to)}\n${block}${text.slice(to)}`, start: start + shift, end: end + shift };
}

function moveDown(text: string, start: number, end: number): TextEdit | null {
  const { from, to } = lineRange(text, start, end);
  if (to >= text.length) return null;
  const nextEnd = lineEnd(text, to + 1);
  const next = text.slice(to + 1, nextEnd);
  const moved = `${text.slice(0, from)}${next}\n${text.slice(from, to)}${text.slice(nextEnd)}`;
  return { text: moved, start: start + next.length + 1, end: end + next.length + 1 };
}

function moveUp(text: string, start: number, end: number): TextEdit | null {
  const { from, to } = lineRange(text, start, end);
  if (from === 0) return null;
  const prevStart = from === 1 ? 0 : text.lastIndexOf("\n", from - 2) + 1;
  const prev = text.slice(prevStart, from - 1);
  const moved = `${text.slice(0, prevStart)}${text.slice(from, to)}\n${prev}${text.slice(to)}`;
  return { text: moved, start: start - prev.length - 1, end: end - prev.length - 1 };
}

/**
 * Moves the current line (or every selected line) one line up or down, keeping the cursor offset.
 * @param text - Full text.
 * @param start - Selection start.
 * @param end - Selection end.
 * @param dir - 1 to move down, -1 to move up.
 * @returns New text and selection, or null when the block is already at the edge.
 */
export function moveLines(text: string, start: number, end: number, dir: -1 | 1): TextEdit | null {
  return dir === 1 ? moveDown(text, start, end) : moveUp(text, start, end);
}
