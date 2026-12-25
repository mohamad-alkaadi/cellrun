import { needsSemicolon, scanCSharp, type CSharpItem, type CSharpItemKind } from "./hoist-csharp";
import { withMarkers, type Built } from "./markers";

const ENTRY_POINT = /\bstatic\s+(?:async\s+)?(?:void|int|Task(?:<int>)?)\s+Main\s*\(/;
const ACCESS_MODIFIERS = /(^|\n)(\s*)(?:(?:public|private|protected|internal)\s+)+/;
const HAS_STATIC = /^(?:\[[^\]]*\]\s*)*(?:(?:public|private|protected|internal)\s+)*static\b/;

/** A top-level program needs at least one real statement (a lone `;` is rejected). */
const NO_STATEMENTS = "System.Console.Out.Flush();";

function collect(items: CSharpItem[], kind: CSharpItemKind): string[] {
  return items.filter((item) => item.kind === kind).map((item) => item.text);
}

function unique(texts: string[]): string[] {
  return [...new Map(texts.map((t) => [t.replace(/\s+/g, " "), t])).values()];
}

/** Local functions cannot carry accessibility modifiers, so they are dropped. */
function localFunction(method: string): string {
  return method.replace(ACCESS_MODIFIERS, "$1$2");
}

function topLevel(statements: string[], methods: string[]): string {
  return [...statements, ...methods.map(localFunction)].join("\n") || NO_STATEMENTS;
}

/** A top-level `static ... Main` method becomes a real entry point inside `class Program`. */
function entryClass(methods: string[]): string {
  const members = methods.map((m) => (HAS_STATIC.test(m) ? m : `static ${m}`));
  return `class Program\n{\n${members.join("\n\n")}\n}`;
}

function userDefinesMain(types: string[], methods: string[]): boolean {
  return types.some((t) => ENTRY_POINT.test(t)) || methods.some((m) => ENTRY_POINT.test(m));
}

/** Flushes the console, prints the marker verbatim and flushes again. */
function markerStatement(text: string): string {
  return `System.Console.Out.Flush(); System.Console.Out.Write("${text}"); System.Console.Out.Flush();`;
}

/** Each cell's statements, terminated first, with the flushed marker glued to the first one. */
function bodyLines(perCell: CSharpItem[][], token?: string): string[] {
  const terminated = (items: CSharpItem[]) => collect(items, "body").map((s) => (needsSemicolon(s) ? `${s};` : s));
  return withMarkers(perCell.map(terminated), token, markerStatement);
}

function mainOwner(perCell: CSharpItem[][]): number | null {
  const at = perCell.findIndex((its) => userDefinesMain(collect(its, "type"), collect(its, "method")));
  return at === -1 ? null : at;
}

/**
 * Merges C# cells 1..N into one `Program.cs` using top-level statements:
 * `using` directives are deduplicated and hoisted, statements keep their order,
 * methods become local functions, and type declarations go last (a C# rule).
 * When a cell defines its own `Main`, the loose statements are not wrapped.
 * @param cells - Source of each code cell, in notebook order.
 * @param token - Optional per-run token; adds a flushed marker before every cell's statements.
 * @returns The generated source and the owner of a user-written `Main`.
 */
export function buildCSharpBuilt(cells: string[], token?: string): Built {
  const perCell = cells.map(scanCSharp);
  const items = perCell.flat();
  const [types, methods] = [collect(items, "type"), collect(items, "method")];
  const head = [unique(collect(items, "using")).join("\n"), unique(collect(items, "assembly")).join("\n")];
  const hasMainMethod = methods.some((m) => ENTRY_POINT.test(m));
  const owner = mainOwner(perCell);
  const middle = owner !== null ? [] : [topLevel(bodyLines(perCell, token), methods)];
  const tail = [...(hasMainMethod ? [entryClass(methods)] : []), ...types];
  return { source: [...head, ...middle, tail.join("\n\n")].filter(Boolean).join("\n\n") + "\n", mainOwner: owner };
}

/**
 * Merges C# cells 1..N into one `Program.cs` using top-level statements.
 * @param cells - Source of each code cell, in notebook order.
 * @returns The generated C# source (no markers).
 */
export function buildCSharpSource(cells: string[]): string {
  return buildCSharpBuilt(cells).source;
}
