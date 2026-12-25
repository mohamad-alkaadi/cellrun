import { needsSemicolon, scanJava, type JavaItem, type JavaItemKind } from "./hoist-java";
import { withMarkers, type Built } from "./markers";

const ENTRY_POINT = /\bvoid\s+main\s*\(/;
const MAIN_TYPE = /^(?:(?:public|final|abstract|sealed|non-sealed|strictfp)\s+)*(?:class|interface|enum|record)\s+Main\b/;
const HAS_STATIC = /^(?:(?:public|private|protected|final|synchronized)\s+)*static\b/;
const MODIFIER_PREFIX = /^(?:@\w+(?:\([^)]*\))?\s*)*/;

function collect(items: JavaItem[], kind: JavaItemKind): JavaItem[] {
  return items.filter((item) => item.kind === kind);
}

function unique(texts: string[]): string[] {
  return [...new Map(texts.map((t) => [t.replace(/\s+/g, " "), t])).values()];
}

function indent(text: string, pad: string): string {
  return text.split("\n").map((l) => (l.trim() ? pad + l : l)).join("\n");
}

/** Methods become static members of `Main` so statements can call them directly. */
function asStatic(method: string): string {
  const annotations = MODIFIER_PREFIX.exec(method)?.[0] ?? "";
  const rest = method.slice(annotations.length);
  return annotations + (HAS_STATIC.test(rest) ? rest : `static ${rest}`);
}

function mainMethod(lines: string[]): string {
  const inner = lines.length ? `\n${indent(lines.join("\n"), "        ")}\n    ` : "";
  return `    public static void main(String[] args) throws Exception {${inner}}`;
}

function mainClass(methods: JavaItem[], wrap: boolean, body: string[]): string {
  const members = methods.map((m) => indent(asStatic(m.text), "    "));
  if (wrap) members.push(mainMethod(body));
  return `public class Main {\n${members.join("\n\n")}\n}`;
}

/** Flushes `System.out`, prints the marker verbatim and flushes again. */
function markerStatement(text: string): string {
  return `System.out.flush(); System.out.print("${text}"); System.out.flush();`;
}

/** Each cell's statements, terminated first, with the flushed marker glued to the first one. */
function bodyLines(perCell: JavaItem[][], token?: string): string[] {
  const terminated = (items: JavaItem[]) => collect(items, "body").map((s) => (needsSemicolon(s.text) ? `${s.text};` : s.text));
  return withMarkers(perCell.map(terminated), token, markerStatement);
}

function definesMain(items: JavaItem[]): { type: boolean; method: boolean } {
  const type = collect(items, "type").some((t) => MAIN_TYPE.test(t.head.replace(MODIFIER_PREFIX, "").trimStart()) && ENTRY_POINT.test(t.head));
  return { type, method: collect(items, "method").some((m) => ENTRY_POINT.test(m.head)) };
}

/**
 * Merges Java cells 1..N into one `Main.java`: `import` directives are
 * deduplicated and hoisted, `package` lines are dropped, top-level types lose
 * `public` (a file may hold one public class), methods become static members of
 * `Main`, and the remaining statements run inside `main(String[]) throws Exception`.
 * If a cell defines its own `Main` class or `void main(...)`, nothing is wrapped.
 * @param cells - Source of each code cell, in notebook order.
 * @param token - Optional per-run token; adds a flushed marker before every cell's statements.
 * @returns The generated source and the owner of a user-written entry point.
 */
export function buildJavaBuilt(cells: string[], token?: string): Built {
  const perCell = cells.map(scanJava);
  const items = perCell.flat();
  const [types, methods] = [collect(items, "type"), collect(items, "method")];
  const mains = definesMain(items);
  const owner = perCell.findIndex((its) => {
    const m = definesMain(its);
    return m.type || m.method;
  });
  const wrap = !mains.type && !mains.method;
  const parts = [unique(collect(items, "import").map((i) => i.text)).join("\n"), types.map((t) => t.text).join("\n\n")];
  if (!mains.type) parts.push(mainClass(methods, wrap, bodyLines(perCell, token)));
  return { source: parts.filter(Boolean).join("\n\n") + "\n", mainOwner: owner === -1 ? null : owner };
}

/**
 * Merges Java cells 1..N into one `Main.java`.
 * @param cells - Source of each code cell, in notebook order.
 * @returns The generated Java source (no markers).
 */
export function buildJavaSource(cells: string[]): string {
  return buildJavaBuilt(cells).source;
}
