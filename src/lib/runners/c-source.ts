import { scanC, type CItem, type CItemKind } from "./c-scanner";
import { withMarkers, type Built } from "./markers";

/** How a C-family language is scanned and wrapped. */
export interface SourceStyle {
  scan: (src: string) => CItem[];
  mainHead: string;
  /** Headers the marker statement needs (added only when markers are injected). */
  markerIncludes: string[];
  /** Statement that flushes stdout, prints `text` verbatim and flushes again. */
  markerStatement: (text: string) => string;
}

function collect(items: CItem[], kind: CItemKind): string[] {
  return items.filter((item) => item.kind === kind).map((item) => item.text);
}

function unique(lines: string[]): string[] {
  return [...new Set(lines)];
}

function indent(lines: string[]): string {
  return lines.map((line) => line.split("\n").map((l) => `    ${l}`).join("\n")).join("\n");
}

const isMain = (fn: string): boolean => /\bmain\s*\(/.test(fn);

/** Index of the first cell that defines its own `main`, or null. */
function mainOwner(perCell: CItem[][]): number | null {
  const at = perCell.findIndex((items) => collect(items, "function").some(isMain));
  return at === -1 ? null : at;
}

/** Each cell's loose statements, with its flushed marker glued to the first one when a token is given. */
function bodyLines(perCell: CItem[][], style: SourceStyle, token?: string): string[] {
  return withMarkers(perCell.map((items) => collect(items, "body")), token, style.markerStatement);
}

/** The helper includes go first, then `#line 1` restarts numbering so compiler errors match the clean source. */
function withMarkerIncludes(source: string, style: SourceStyle): string {
  return `${style.markerIncludes.join("\n")}\n#line 1\n${source}`;
}

/**
 * Merges C-family cells 1..N into one translation unit: directives, types and
 * functions are hoisted above `main`, the rest runs inside it.
 * If a cell defines its own `main`, no wrapper (and no marker) is generated.
 * @param cells - Source of each code cell, in notebook order.
 * @param style - Scanner and `main` signature for the language.
 * @param token - Optional per-run token; adds a flushed stdout marker before every cell's statements.
 * @returns The generated source and the cell that owns a user-written `main`, if any.
 */
export function buildMergedBuilt(cells: string[], style: SourceStyle, token?: string): Built {
  const perCell = cells.map(style.scan);
  const items = perCell.flat();
  const mainOwnerIndex = mainOwner(perCell);
  const sections = [unique(collect(items, "directive")).join("\n"), collect(items, "type").join("\n"), collect(items, "function").join("\n\n")];
  if (mainOwnerIndex === null) {
    sections.push(`${style.mainHead} {\n${indent(bodyLines(perCell, style, token))}\n    return 0;\n}`);
  }
  const source = sections.filter(Boolean).join("\n\n") + "\n";
  return { source: token && mainOwnerIndex === null ? withMarkerIncludes(source, style) : source, mainOwner: mainOwnerIndex };
}

/**
 * Merges C cells 1..N into one translation unit wrapped in `int main(void)`.
 * @param cells - Source of each code cell, in notebook order.
 * @param token - Optional per-run marker token.
 * @returns The generated source and the owner of a user-written `main`.
 */
export function buildCBuilt(cells: string[], token?: string): Built {
  const markerStatement = (t: string) => `fflush(stdout); fputs("${t}", stdout); fflush(stdout);`;
  return buildMergedBuilt(cells, { scan: scanC, mainHead: "int main(void)", markerIncludes: ["#include <stdio.h>"], markerStatement }, token);
}

/**
 * Merges C cells 1..N into one translation unit wrapped in `int main(void)`.
 * @param cells - Source of each code cell, in notebook order.
 * @returns The generated C source (no markers).
 */
export function buildCSource(cells: string[]): string {
  return buildCBuilt(cells).source;
}
