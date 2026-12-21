import { maskSource } from "./mask";

const IMPORT_RE =
  /^[ \t]*import[ \t]+(?:type[ \t]+)?(?:[\w*${},\s]+?[ \t\n]+from[ \t\n]+)?(["'])[^"'\n]+\1(?:[ \t]*(?:with|assert)[ \t]*\{[^}]*\})?[ \t]*;?[ \t]*$/gm;

interface Split {
  imports: string[];
  body: string;
}

function splitCell(cell: string): Split {
  const mask = maskSource(cell);
  const imports: string[] = [];
  let body = "";
  let last = 0;
  for (const match of cell.matchAll(IMPORT_RE)) {
    const at = match.index + match[0].search(/\S/);
    if (mask[at] !== "i") continue;
    imports.push(match[0].trim());
    body += cell.slice(last, match.index);
    last = match.index + match[0].length;
  }
  return { imports, body: body + cell.slice(last) };
}

/**
 * Merges JS/TS cells 1..N sequentially, hoisting `import` / `import type`
 * statements (deduplicated) to the top of the file.
 * @param cells - Source of each code cell, in notebook order.
 * @returns The generated module source.
 */
export function buildJsSource(cells: string[]): string {
  const parts = cells.map(splitCell);
  const imports = [...new Set(parts.flatMap((p) => p.imports))];
  const bodies = parts.map((p) => p.body.trim()).filter(Boolean);
  const head = imports.join("\n");
  return [head, ...bodies].filter(Boolean).join("\n\n") + "\n";
}
