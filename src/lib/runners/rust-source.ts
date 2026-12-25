import { scanRust, type RustItem, type RustItemKind } from "./hoist-rust";
import { withMarkers, type Built } from "./markers";

const BLOCK_STATEMENT = /^(?:'\w+\s*:\s*)?(?:(?:if|match|loop|while|for|unsafe)\b|\{)/;

function collect(items: RustItem[], kind: RustItemKind): string[] {
  return items.filter((item) => item.kind === kind).map((item) => item.text);
}

function unique(texts: string[]): string[] {
  return [...new Map(texts.map((t) => [t.replace(/\s+/g, " "), t])).values()];
}

const isMain = (d: string): boolean => /^(?:#\[[^\n]*\]\s*)*(?:pub\s+)?(?:async\s+)?fn\s+main\s*[(<]/.test(d);

/** Flushes stdout, prints the marker, flushes again (Rust's stdout is line-buffered). */
function markerStatement(text: string): string {
  const flush = "let _ = std::io::Write::flush(&mut std::io::stdout());";
  return `{ ${flush} std::print!("${text}"); ${flush} }`;
}

function terminate(statement: string): string {
  if (statement.endsWith(";")) return statement;
  const bare = statement.replace(/^(?:#\[[^\n]*\]\s*)+/, "");
  return statement.endsWith("}") && BLOCK_STATEMENT.test(bare) ? statement : `${statement};`;
}

function mainFunc(body: string[]): string {
  const lines = body.flatMap((b) => b.split("\n")).map((l) => (l ? `    ${l}` : l));
  return `fn main() {\n${lines.join("\n")}\n}`;
}

/** Each cell's statements, terminated first (the glued marker must not change how a statement ends). */
function bodyLines(perCell: RustItem[][], token?: string): string[] {
  return withMarkers(perCell.map((items) => collect(items, "body").map(terminate)), token, markerStatement);
}

/**
 * Merges Rust cells 1..N into one file: crate attributes and `use` lines are
 * deduplicated and hoisted, declarations follow, and the remaining statements
 * run inside `fn main()` unless a cell already defines it.
 * @param cells - Source of each code cell, in notebook order.
 * @param token - Optional per-run token; adds a flushed marker before every cell's statements.
 * @returns The generated source and the owner of a user-written `main`.
 */
export function buildRustBuilt(cells: string[], token?: string): Built {
  const perCell = cells.map(scanRust);
  const items = perCell.flat();
  const owner = perCell.findIndex((its) => collect(its, "decl").some(isMain));
  const sections = [unique(collect(items, "crate")).join("\n"), unique(collect(items, "use")).join("\n"), collect(items, "decl").join("\n\n")];
  if (owner === -1) sections.push(mainFunc(bodyLines(perCell, token)));
  return { source: sections.filter(Boolean).join("\n\n") + "\n", mainOwner: owner === -1 ? null : owner };
}

/**
 * Merges Rust cells 1..N into one file.
 * @param cells - Source of each code cell, in notebook order.
 * @returns The generated Rust source (no markers).
 */
export function buildRustSource(cells: string[]): string {
  return buildRustBuilt(cells).source;
}
