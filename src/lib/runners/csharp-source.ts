import { needsSemicolon, scanCSharp, type CSharpItem, type CSharpItemKind } from "./hoist-csharp";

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

function topLevel(body: string[], methods: string[]): string {
  const statements = body.map((s) => (needsSemicolon(s) ? `${s};` : s));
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

/**
 * Merges C# cells 1..N into one `Program.cs` using top-level statements:
 * `using` directives are deduplicated and hoisted, statements keep their order,
 * methods become local functions, and type declarations go last (a C# rule).
 * When a cell defines its own `Main`, the loose statements are not wrapped.
 * @param cells - Source of each code cell, in notebook order.
 * @returns The generated C# source.
 */
export function buildCSharpSource(cells: string[]): string {
  const items = cells.flatMap(scanCSharp);
  const [types, methods] = [collect(items, "type"), collect(items, "method")];
  const head = [unique(collect(items, "using")).join("\n"), unique(collect(items, "assembly")).join("\n")];
  const hasMainMethod = methods.some((m) => ENTRY_POINT.test(m));
  const middle = userDefinesMain(types, methods) ? [] : [topLevel(collect(items, "body"), methods)];
  const tail = [...(hasMainMethod ? [entryClass(methods)] : []), ...types];
  return [...head, ...middle, tail.join("\n\n")].filter(Boolean).join("\n\n") + "\n";
}
