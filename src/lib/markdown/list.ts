import { parseInline, type Inline } from "./inline";
import { ITEM, expandTabs, parseMarkdown, type Block } from "./parse";

/** One list item: its text, an optional task checkbox and nested blocks (sub-lists, extra paragraphs). */
export interface ListItem {
  inlines: Inline[];
  /** `null` for a normal item, otherwise the checkbox state. */
  checked: boolean | null;
  children: Block[];
}

const indentOf = (line: string): number => line.length - line.trimStart().length;

function makeItem(text: string, rest: string[]): ListItem {
  const task = /^\[([ xX])\]\s+(.*)$/.exec(text);
  const margin = Math.min(...rest.filter((l) => l.trim() !== "").map(indentOf), Infinity);
  const inner = rest.map((l) => l.slice(Math.min(margin, indentOf(l)))).join("\n");
  return { inlines: parseInline(task ? task[2] : text), checked: task ? task[1] !== " " : null, children: parseMarkdown(inner) };
}

function continues(lines: string[], i: number, base: number): boolean {
  const line = expandTabs(lines[i]);
  if (line.trim() !== "") return indentOf(line) > base || (indentOf(line) === base && ITEM.test(line));
  const next = lines.slice(i + 1).find((l) => l.trim() !== "");
  return next !== undefined && indentOf(expandTabs(next)) > base;
}

/**
 * Parses a (possibly nested) bullet, numbered or task list starting at an item line.
 * @param lines - Source lines.
 * @param start - Index of the first item.
 * @returns The list block and the index after it.
 */
export function takeList(lines: string[], start: number): [Block, number] {
  const first = ITEM.exec(expandTabs(lines[start])) as RegExpExecArray;
  const ordered = /\d/.test(first[2]);
  const items: ListItem[] = [];
  let i = start;
  while (i < lines.length && continues(lines, i, first[1].length)) {
    const head = ITEM.exec(expandTabs(lines[i]));
    if (!head || head[1].length !== first[1].length || /\d/.test(head[2]) !== ordered) break;
    const rest: string[] = [];
    i++;
    while (i < lines.length && continues(lines, i, first[1].length) && !(ITEM.test(expandTabs(lines[i])) && indentOf(expandTabs(lines[i])) === first[1].length)) rest.push(expandTabs(lines[i++]));
    items.push(makeItem(head[3], rest));
  }
  return [{ kind: "list", ordered, start: ordered ? parseInt(first[2], 10) : 1, items }, Math.max(i, start + 1)];
}
