import { withMarkers, type Built } from "./markers";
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

/** `process.stdout.write` shares the stream with `console.log`, so ordering is preserved. */
function markerStatement(text: string): string {
  return `process.stdout.write("${text}");`;
}

/**
 * Merges JS/TS cells 1..N sequentially, hoisting `import` / `import type`
 * statements (deduplicated) to the top of the file.
 * @param cells - Source of each code cell, in notebook order.
 * @param token - Optional per-run token; a marker is written before every cell (empty cells included).
 * @returns The generated module source (JS/TS have no user `main`, so the owner is always null).
 */
export function buildJsBuilt(cells: string[], token?: string): Built {
  const parts = cells.map(splitCell);
  const imports = [...new Set(parts.flatMap((p) => p.imports))];
  const bodies = withMarkers(parts.map((p) => [p.body.trim()].filter(Boolean)), token, markerStatement);
  return { source: [imports.join("\n"), ...bodies].filter(Boolean).join("\n\n") + "\n", mainOwner: null };
}

/**
 * Merges JS/TS cells 1..N sequentially.
 * @param cells - Source of each code cell, in notebook order.
 * @returns The generated module source (no markers).
 */
export function buildJsSource(cells: string[]): string {
  return buildJsBuilt(cells).source;
}
