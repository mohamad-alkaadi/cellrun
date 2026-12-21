import { scanGo, type GoItem, type GoItemKind } from "./hoist-go";

function collect(items: GoItem[], kind: GoItemKind): string[] {
  return items.filter((item) => item.kind === kind).map((item) => item.text);
}

function importBlock(specs: string[]): string {
  const unique = [...new Set(specs.map((s) => s.replace(/\s+/g, " ")))];
  return unique.length === 0 ? "" : `import (\n${unique.map((s) => `\t${s}`).join("\n")}\n)`;
}

function definesMain(decls: string[]): boolean {
  return decls.some((d) => /^func\s+main\s*\(/.test(d));
}

function mainFunc(body: string[]): string {
  const lines = body.flatMap((b) => b.split("\n")).map((l) => `\t${l}`);
  return `func main() {\n${lines.join("\n")}\n}`;
}

/**
 * Merges Go cells 1..N into one `package main` file: imports are merged and
 * deduplicated, type/const/var/func declarations are hoisted, and remaining
 * statements run inside `func main()` unless a cell already defines it.
 * @param cells - Source of each code cell, in notebook order.
 * @returns The generated Go source.
 */
export function buildGoSource(cells: string[]): string {
  const items = cells.flatMap(scanGo);
  const decls = collect(items, "decl");
  const sections = ["package main", importBlock(collect(items, "import")), decls.join("\n\n")];
  if (!definesMain(decls)) sections.push(mainFunc(collect(items, "body")));
  return sections.filter(Boolean).join("\n\n") + "\n";
}
