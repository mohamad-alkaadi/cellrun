import { scanC, type CItem, type CItemKind } from "./c-scanner";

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
 * Merges C cells 1..N into one translation unit: directives, types and
 * functions are hoisted above `int main(void)`, the rest runs inside it.
 * If a cell defines its own `main`, no wrapper is generated.
 * @param cells - Source of each code cell, in notebook order.
 * @returns The generated C source.
 */
export function buildCSource(cells: string[]): string {
  const items = cells.flatMap(scanC);
  const functions = collect(items, "function");
  const sections = [
    unique(collect(items, "directive")).join("\n"),
    collect(items, "type").join("\n"),
    functions.join("\n\n"),
  ];
  if (!definesMain(functions)) {
    const body = indent(collect(items, "body"));
    sections.push(`int main(void) {\n${body}\n    return 0;\n}`);
  }
  return sections.filter(Boolean).join("\n\n") + "\n";
}
