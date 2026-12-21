import { scanRust, type RustItem, type RustItemKind } from "./hoist-rust";

const BLOCK_STATEMENT = /^(?:'\w+\s*:\s*)?(?:(?:if|match|loop|while|for|unsafe)\b|\{)/;

function collect(items: RustItem[], kind: RustItemKind): string[] {
  return items.filter((item) => item.kind === kind).map((item) => item.text);
}

function unique(texts: string[]): string[] {
  return [...new Map(texts.map((t) => [t.replace(/\s+/g, " "), t])).values()];
}

function definesMain(decls: string[]): boolean {
  return decls.some((d) => /^(?:#\[[^\n]*\]\s*)*(?:pub\s+)?(?:async\s+)?fn\s+main\s*[(<]/.test(d));
}

function terminate(statement: string): string {
  if (statement.endsWith(";")) return statement;
  const bare = statement.replace(/^(?:#\[[^\n]*\]\s*)+/, "");
  return statement.endsWith("}") && BLOCK_STATEMENT.test(bare) ? statement : `${statement};`;
}

function mainFunc(body: string[]): string {
  const lines = body.map(terminate).flatMap((b) => b.split("\n")).map((l) => (l ? `    ${l}` : l));
  return `fn main() {\n${lines.join("\n")}\n}`;
}

/**
 * Merges Rust cells 1..N into one file: crate attributes and `use` lines are
 * deduplicated and hoisted, declarations follow, and the remaining statements
 * run inside `fn main()` unless a cell already defines it.
 * @param cells - Source of each code cell, in notebook order.
 * @returns The generated Rust source.
 */
export function buildRustSource(cells: string[]): string {
  const items = cells.flatMap(scanRust);
  const decls = collect(items, "decl");
  const sections = [unique(collect(items, "crate")).join("\n"), unique(collect(items, "use")).join("\n"), decls.join("\n\n")];
  if (!definesMain(decls)) sections.push(mainFunc(collect(items, "body")));
  return sections.filter(Boolean).join("\n\n") + "\n";
}
