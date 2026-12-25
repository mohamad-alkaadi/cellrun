import { scanGo, type GoItem, type GoItemKind } from "./hoist-go";
import { withMarkers, type Built } from "./markers";

/** Aliased so it never clashes with a user import of `os`. */
/** Kept on the `package` line so line numbers do not move. */
const PACKAGE_WITH_OS = 'package main; import __cr_os "os"';

function collect(items: GoItem[], kind: GoItemKind): string[] {
  return items.filter((item) => item.kind === kind).map((item) => item.text);
}

function importBlock(specs: string[]): string {
  const unique = [...new Set(specs.map((s) => s.replace(/\s+/g, " ")))];
  return unique.length === 0 ? "" : `import (\n${unique.map((s) => `\t${s}`).join("\n")}\n)`;
}

const isMain = (d: string): boolean => /^func\s+main\s*\(/.test(d);

function mainFunc(body: string[]): string {
  const lines = body.flatMap((b) => b.split("\n")).map((l) => `\t${l}`);
  return `func main() {\n${lines.join("\n")}\n}`;
}

/** Each cell's loose statements, with an unbuffered stdout write of its marker glued to the first one. */
function bodyLines(perCell: GoItem[][], token?: string): string[] {
  const write = (text: string) => `__cr_os.Stdout.WriteString("${text}");`;
  return withMarkers(perCell.map((items) => collect(items, "body")), token, write);
}

/**
 * Merges Go cells 1..N into one `package main` file: imports are merged and
 * deduplicated, type/const/var/func declarations are hoisted, and remaining
 * statements run inside `func main()` unless a cell already defines it.
 * @param cells - Source of each code cell, in notebook order.
 * @param token - Optional per-run token; adds an unbuffered marker write before every cell's statements.
 * @returns The generated source and the owner of a user-written `main`.
 */
export function buildGoBuilt(cells: string[], token?: string): Built {
  const perCell = cells.map(scanGo);
  const items = perCell.flat();
  const decls = collect(items, "decl");
  const owner = perCell.findIndex((its) => collect(its, "decl").some(isMain));
  const marked = token !== undefined && owner === -1;
  const sections = [marked ? PACKAGE_WITH_OS : "package main", importBlock(collect(items, "import")), decls.join("\n\n")];
  if (owner === -1) sections.push(mainFunc(bodyLines(perCell, token)));
  return { source: sections.filter(Boolean).join("\n\n") + "\n", mainOwner: owner === -1 ? null : owner };
}

/**
 * Merges Go cells 1..N into one `package main` file.
 * @param cells - Source of each code cell, in notebook order.
 * @returns The generated Go source (no markers).
 */
export function buildGoSource(cells: string[]): string {
  return buildGoBuilt(cells).source;
}
