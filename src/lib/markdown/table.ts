import { parseInline, type Inline } from "./inline";
import type { Block } from "./parse";

/** Column alignment taken from the `:---:` row. */
export type Align = "left" | "center" | "right" | null;

const SEPARATOR = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;

/** Splits one table row on unescaped pipes and drops the outer pipes. */
function cells(line: string): string[] {
  const body = line.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "");
  return body.split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
}

function alignOf(cell: string): Align {
  const left = cell.startsWith(":");
  const right = cell.endsWith(":");
  if (left && right) return "center";
  return right ? "right" : left ? "left" : null;
}

/**
 * Tells whether a table begins at a line: a row containing `|` followed by a `---|---` separator row.
 * @param lines - Source lines.
 * @param i - Candidate header index.
 * @returns True for a GitHub-style table start.
 */
export function isTableStart(lines: string[], i: number): boolean {
  return i + 1 < lines.length && lines[i].includes("|") && lines[i + 1].includes("-") && SEPARATOR.test(lines[i + 1]);
}

/**
 * Parses a table starting at a header row.
 * @param lines - Source lines.
 * @param start - Header row index.
 * @returns The table block and the index after its last row.
 */
export function takeTable(lines: string[], start: number): [Block, number] {
  const head = cells(lines[start]).map(parseInline);
  const align = cells(lines[start + 1]).map(alignOf);
  const rows: Inline[][][] = [];
  let i = start + 2;
  while (i < lines.length && lines[i].trim() !== "" && lines[i].includes("|")) rows.push(cells(lines[i++]).map(parseInline));
  return [{ kind: "table", align, head, rows }, i];
}
