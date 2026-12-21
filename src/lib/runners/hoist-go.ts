import { maskSource } from "./mask";

/** Category of a top-level Go item. */
export type GoItemKind = "package" | "import" | "decl" | "body";

/** One top-level piece of a Go cell; imports are one item per import spec. */
export interface GoItem {
  kind: GoItemKind;
  text: string;
}

const DECL_KEYWORDS = new Set(["type", "const", "var"]);
const FUNC_DECL = /^func\s*(?:\([^)]*\)\s*)?[A-Za-z_]\w*\s*[([]/;
const IMPORT_SPEC = /(?:[A-Za-z_.]\w*\s+)?(["`])\s*\1/g;

function endsStatement(line: string): boolean {
  const t = line.trimEnd();
  if (t === "") return true;
  if (t.endsWith("++") || t.endsWith("--")) return true;
  return /[\w)\]}"'`]$/.test(t) || t.charCodeAt(t.length - 1) > 127;
}

function itemEnd(mask: string, start: number): number {
  let depth = 0;
  let lineStart = start;
  for (let j = start; j < mask.length; j++) {
    const c = mask[j];
    if ("{([".includes(c)) depth++;
    if ("})]".includes(c)) depth--;
    if (c !== "\n") continue;
    if (depth <= 0 && endsStatement(mask.slice(lineStart, j))) return j;
    lineStart = j + 1;
  }
  return mask.length;
}

function importSpecs(src: string, mask: string, start: number, end: number): GoItem[] {
  const specs: GoItem[] = [];
  const from = start + "import".length;
  for (const m of mask.slice(from, end).matchAll(IMPORT_SPEC)) {
    const at = from + (m.index ?? 0);
    specs.push({ kind: "import", text: src.slice(at, at + m[0].length) });
  }
  return specs;
}

function classifyItem(src: string, mask: string, start: number, end: number): GoItem[] {
  const text = src.slice(start, end).trim();
  const word = /^[A-Za-z_]\w*/.exec(mask.slice(start, end))?.[0] ?? "";
  if (word === "package") return [{ kind: "package", text }];
  if (word === "import") return importSpecs(src, mask, start, end);
  const isDecl = DECL_KEYWORDS.has(word) || (word === "func" && FUNC_DECL.test(mask.slice(start, end)));
  return [{ kind: isDecl ? "decl" : "body", text }];
}

/**
 * Splits Go source into top-level items using Go's newline statement rules.
 * @param src - Raw cell source.
 * @returns Items in source order; comments between items are dropped.
 */
export function scanGo(src: string): GoItem[] {
  const mask = maskSource(src, { rawBackticks: true, keepQuotes: true, blankNewlines: true });
  const items: GoItem[] = [];
  let i = 0;
  while (i < mask.length) {
    if (/\s/.test(mask[i])) { i++; continue; }
    const end = itemEnd(mask, i);
    items.push(...classifyItem(src, mask, i, end));
    i = Math.max(end, i + 1);
  }
  return items;
}
