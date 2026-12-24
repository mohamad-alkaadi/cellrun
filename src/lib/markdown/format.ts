import { lineRange, transformLines, type LineResult, type TextEdit } from "../shortcuts/text-edit";

/** Toolbar / shortcut actions of the Markdown editor. */
export type FormatAction =
  | "heading" | "bold" | "italic" | "strike" | "code" | "link" | "quote"
  | "numbered" | "bullets" | "tasks" | "rule" | "table" | "codeblock";

/**
 * Wraps the selection in a mark (`**`, `_`, `~~`, `` ` ``), or removes the mark when it is already there.
 * With nothing selected a placeholder is inserted and selected.
 * @param text - Full text.
 * @param start - Selection start.
 * @param end - Selection end.
 * @param mark - Delimiter placed on both sides.
 * @param placeholder - Text used when the selection is empty.
 * @returns New text and selection.
 */
export function toggleWrap(text: string, start: number, end: number, mark: string, placeholder: string): TextEdit {
  const n = mark.length;
  if (text.slice(start - n, start) === mark && text.slice(end, end + n) === mark) {
    return { text: text.slice(0, start - n) + text.slice(start, end) + text.slice(end + n), start: start - n, end: end - n };
  }
  const body = start === end ? placeholder : text.slice(start, end);
  const next = text.slice(0, start) + mark + body + mark + text.slice(end);
  return { text: next, start: start + n, end: start + n + body.length };
}

/** Applies `fn` to every selected line, giving it the line's position in the selection. */
function eachLine(text: string, start: number, end: number, fn: (line: string, n: number) => LineResult): TextEdit {
  let n = 0;
  return transformLines(text, start, end, (line) => fn(line, n++));
}

/**
 * Adds a line prefix (`> `, `- `, `- [ ] `) to every selected line, or removes it when all of them have it.
 * @param text - Full text.
 * @param start - Selection start.
 * @param end - Selection end.
 * @param prefix - The marker including its trailing space.
 * @returns New text and selection.
 */
export function togglePrefix(text: string, start: number, end: number, prefix: string): TextEdit {
  const { from, to } = lineRange(text, start, end);
  const all = text.slice(from, to).split("\n").every((l) => l.startsWith(prefix));
  return eachLine(text, start, end, (line) => {
    if (all) return { line: line.slice(prefix.length), at: 0, delta: -prefix.length };
    return { line: prefix + line, at: 0, delta: prefix.length };
  });
}

const NUMBER = /^\d+\. /;

/** Numbers the selected lines `1. 2. 3.`, or strips the numbers when they are all numbered. */
function toggleNumbered(text: string, start: number, end: number): TextEdit {
  const { from, to } = lineRange(text, start, end);
  const all = text.slice(from, to).split("\n").every((l) => NUMBER.test(l));
  return eachLine(text, start, end, (line, n) => {
    const old = all ? (NUMBER.exec(line)?.[0].length ?? 0) : 0;
    const add = all ? "" : `${n + 1}. `;
    return { line: add + line.slice(old), at: 0, delta: add.length - old };
  });
}

/** Cycles the heading level of the line(s): none, `#`, `##`, `###`, none. */
function cycleHeading(text: string, start: number, end: number): TextEdit {
  return eachLine(text, start, end, (line) => {
    const level = /^(#{1,6}) /.exec(line)?.[1].length ?? 0;
    const add = level >= 3 ? "" : "#".repeat(level + 1) + " ";
    const old = level === 0 ? 0 : level + 1;
    return { line: add + line.slice(old), at: 0, delta: add.length - old };
  });
}

/** Puts `block` on its own lines at the caret (or replaces the selection) and selects `select` inside it. */
function insertBlock(text: string, start: number, end: number, block: string, select: [number, number]): TextEdit {
  const lead = start > 0 && text[start - 1] !== "\n" ? "\n" : "";
  const trail = text[end] === undefined || text[end] === "\n" ? "" : "\n";
  const at = start + lead.length;
  return { text: text.slice(0, start) + lead + block + trail + text.slice(end), start: at + select[0], end: at + select[1] };
}

function fence(text: string, start: number, end: number): TextEdit {
  const body = text.slice(start, end);
  const block = "```\n" + body + "\n```";
  return insertBlock(text, start, end, block, body ? [4, 4 + body.length] : [4, 4]);
}

function link(text: string, start: number, end: number): TextEdit {
  const label = text.slice(start, end) || "text";
  const url = "https://";
  const next = `${text.slice(0, start)}[${label}](${url})${text.slice(end)}`;
  const urlAt = start + label.length + 3;
  return { text: next, start: urlAt, end: urlAt + url.length };
}

const TABLE = "| Column 1 | Column 2 |\n| --- | --- |\n|  |  |";

/**
 * Runs one toolbar action on the textarea contents.
 * @param action - Which action.
 * @param text - Full text.
 * @param start - Selection start.
 * @param end - Selection end.
 * @returns New text and selection.
 */
export function applyFormat(action: FormatAction, text: string, start: number, end: number): TextEdit {
  switch (action) {
    case "heading": return cycleHeading(text, start, end);
    case "bold": return toggleWrap(text, start, end, "**", "bold");
    case "italic": return toggleWrap(text, start, end, "_", "italic");
    case "strike": return toggleWrap(text, start, end, "~~", "strikethrough");
    case "code": return toggleWrap(text, start, end, "`", "code");
    case "link": return link(text, start, end);
    case "quote": return togglePrefix(text, start, end, "> ");
    case "bullets": return togglePrefix(text, start, end, "- ");
    case "tasks": return togglePrefix(text, start, end, "- [ ] ");
    case "numbered": return toggleNumbered(text, start, end);
    case "rule": return insertBlock(text, start, end, "---", [3, 3]);
    case "table": return insertBlock(text, start, end, TABLE, [2, 10]);
    default: return fence(text, start, end);
  }
}
