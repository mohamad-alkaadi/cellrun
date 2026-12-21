/** Result of a text transformation: new text plus the new selection range. */
export interface TextEdit {
  text: string;
  start: number;
  end: number;
}

/** Characters inserted (delta > 0) or removed (delta < 0) at an original-text offset. */
export interface LineChange {
  at: number;
  delta: number;
}

/** Per-line transformation result; `at` is the offset inside the line. */
export interface LineResult {
  line: string;
  at: number;
  delta: number;
}

/**
 * Finds the span of whole lines touched by a selection (a trailing line break is excluded).
 * @param text - Full text.
 * @param start - Selection start.
 * @param end - Selection end.
 * @returns Offsets of the first line start and last line end.
 */
export function lineRange(text: string, start: number, end: number): { from: number; to: number } {
  const from = start === 0 ? 0 : text.lastIndexOf("\n", start - 1) + 1;
  const last = end > start && text[end - 1] === "\n" ? end - 1 : end;
  const stop = text.indexOf("\n", last);
  return { from, to: stop === -1 ? text.length : stop };
}

function shiftFor(pos: number, change: LineChange): number {
  if (change.delta > 0) return pos >= change.at ? change.delta : 0;
  return -Math.min(Math.max(pos - change.at, 0), -change.delta);
}

/**
 * Maps an offset of the original text onto the edited text.
 * @param pos - Original offset.
 * @param changes - Insertions/removals expressed in original offsets.
 * @returns The offset in the edited text.
 */
export function mapOffset(pos: number, changes: LineChange[]): number {
  return changes.reduce((p, change) => p + shiftFor(pos, change), pos);
}

/**
 * Applies a per-line transformation to every line touched by the selection.
 * @param text - Full text.
 * @param start - Selection start.
 * @param end - Selection end.
 * @param fn - Transformation for one line.
 * @returns New text and a selection that still covers the same content.
 */
export function transformLines(text: string, start: number, end: number, fn: (line: string) => LineResult): TextEdit {
  const { from, to } = lineRange(text, start, end);
  const changes: LineChange[] = [];
  let offset = from;
  const lines = text.slice(from, to).split("\n").map((original) => {
    const result = fn(original);
    if (result.delta !== 0) changes.push({ at: offset + result.at, delta: result.delta });
    offset += original.length + 1;
    return result.line;
  });
  const next = text.slice(0, from) + lines.join("\n") + text.slice(to);
  return { text: next, start: mapOffset(start, changes), end: mapOffset(end, changes) };
}
