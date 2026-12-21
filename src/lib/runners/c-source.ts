import { scanC, type CItem, type CItemKind } from "./c-scanner";

/** How a C-family language is scanned and wrapped. */
export interface SourceStyle {
  scan: (src: string) => CItem[];
  mainHead: string;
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

function definesMain(functions: string[]): boolean {
  return functions.some((fn) => /\bmain\s*\(/.test(fn));
}

/**
 * Merges C-family cells 1..N into one translation unit: directives, types and
 * functions are hoisted above `main`, the rest runs inside it.
 * If a cell defines its own `main`, no wrapper is generated.
 * @param cells - Source of each code cell, in notebook order.
 * @param style - Scanner and `main` signature for the language.
 * @returns The generated source.
 */
export function buildMergedSource(cells: string[], style: SourceStyle): string {
  const items = cells.flatMap(style.scan);
  const functions = collect(items, "function");
  const sections = [
    unique(collect(items, "directive")).join("\n"),
    collect(items, "type").join("\n"),
    functions.join("\n\n"),
  ];
  if (!definesMain(functions)) {
    const body = indent(collect(items, "body"));
    sections.push(`${style.mainHead} {\n${body}\n    return 0;\n}`);
  }
  return sections.filter(Boolean).join("\n\n") + "\n";
}

/**
 * Merges C cells 1..N into one translation unit wrapped in `int main(void)`.
 * @param cells - Source of each code cell, in notebook order.
 * @returns The generated C source.
 */
export function buildCSource(cells: string[]): string {
  return buildMergedSource(cells, { scan: scanC, mainHead: "int main(void)" });
}
