import { parseInline, type Inline } from "./inline";
import { takeList, type ListItem } from "./list";
import { isTableStart, takeTable, type Align } from "./table";

export { parseInline, type Inline } from "./inline";
export type { ListItem } from "./list";

/** Block Markdown node. */
export type Block =
  | { kind: "heading"; level: number; inlines: Inline[] }
  | { kind: "paragraph"; inlines: Inline[] }
  | { kind: "list"; ordered: boolean; start: number; items: ListItem[] }
  | { kind: "code"; text: string; lang: string }
  | { kind: "quote"; blocks: Block[] }
  | { kind: "table"; align: Align[]; head: Inline[][]; rows: Inline[][][] }
  | { kind: "hr" };

const HEADING = /^ {0,3}(#{1,6})\s+(.*?)(?:\s+#+)?\s*$/;
const RULE = /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/;
const FENCE = /^ {0,3}(```+|~~~+)\s*([\w+#.-]*)/;
const QUOTE = /^ {0,3}>/;
/** A list item marker such as `- `, `* `, `+ `, `1. ` or `2) ` (tabs count as four spaces). */
export const ITEM = /^( *)([-*+]|\d{1,9}[.)])\s+(.*)$/;

/**
 * Expands leading tabs to four spaces so indentation can be compared.
 * @param line - One source line.
 * @returns The line with a space-only indent.
 */
export function expandTabs(line: string): string {
  return line.replace(/^[ \t]+/, (indent) => indent.replace(/\t/g, "    "));
}

function takeFence(lines: string[], start: number, fence: RegExpExecArray): [Block, number] {
  let end = start + 1;
  while (end < lines.length && !lines[end].trimStart().startsWith(fence[1])) end++;
  return [{ kind: "code", text: lines.slice(start + 1, end).join("\n"), lang: fence[2] }, end + 1];
}

function takeQuote(lines: string[], start: number): [Block, number] {
  let end = start;
  const inner: string[] = [];
  while (end < lines.length && QUOTE.test(lines[end])) inner.push(lines[end++].replace(/^ {0,3}> ?/, ""));
  return [{ kind: "quote", blocks: parseMarkdown(inner.join("\n")) }, end];
}

function startsBlock(lines: string[], i: number): boolean {
  const line = lines[i];
  return line.trim() === "" || HEADING.test(line) || FENCE.test(line) || RULE.test(line) || QUOTE.test(line) || ITEM.test(expandTabs(line)) || isTableStart(lines, i);
}

function takeParagraph(lines: string[], start: number): [Block, number] {
  let i = start + 1;
  while (i < lines.length && !startsBlock(lines, i)) i++;
  return [{ kind: "paragraph", inlines: parseInline(lines.slice(start, i).join("\n")) }, i];
}

function takeBlock(lines: string[], i: number): [Block, number] {
  const line = lines[i];
  const heading = HEADING.exec(line);
  if (heading) return [{ kind: "heading", level: heading[1].length, inlines: parseInline(heading[2]) }, i + 1];
  const fence = FENCE.exec(line);
  if (fence) return takeFence(lines, i, fence);
  if (RULE.test(line)) return [{ kind: "hr" }, i + 1];
  if (QUOTE.test(line)) return takeQuote(lines, i);
  if (ITEM.test(expandTabs(line))) return takeList(lines, i);
  if (isTableStart(lines, i)) return takeTable(lines, i);
  return takeParagraph(lines, i);
}

/**
 * Parses a safe Markdown subset into a block tree (no HTML is ever produced). Supports headings, paragraphs
 * with preserved spaces and line breaks, nested bullet / numbered / task lists, block quotes, fenced code,
 * tables and horizontal rules.
 * @param source - Markdown cell source.
 * @returns Block nodes for the renderer.
 */
export function parseMarkdown(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    if (lines[i].trim() === "") { i++; continue; }
    const [block, next] = takeBlock(lines, i);
    blocks.push(block);
    i = next;
  }
  return blocks;
}
