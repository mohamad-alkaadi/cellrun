import { needsSemicolon, scanJava, type JavaItem, type JavaItemKind } from "./hoist-java";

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

function mainMethod(body: JavaItem[]): string {
  const lines = body.map((s) => (needsSemicolon(s.text) ? `${s.text};` : s.text));
  const inner = lines.length ? `\n${indent(lines.join("\n"), "        ")}\n    ` : "";
  return `    public static void main(String[] args) throws Exception {${inner}}`;
}

function mainClass(methods: JavaItem[], wrap: boolean, body: JavaItem[]): string {
  const members = methods.map((m) => indent(asStatic(m.text), "    "));
  if (wrap) members.push(mainMethod(body));
  return `public class Main {\n${members.join("\n\n")}\n}`;
}

/**
 * Merges Java cells 1..N into one `Main.java`: `import` directives are
 * deduplicated and hoisted, `package` lines are dropped, top-level types lose
 * `public` (a file may hold one public class), methods become static members of
 * `Main`, and the remaining statements run inside `main(String[]) throws Exception`.
 * If a cell defines its own `Main` class or `void main(...)`, nothing is wrapped.
 * @param cells - Source of each code cell, in notebook order.
 * @returns The generated Java source.
 */
export function buildJavaSource(cells: string[]): string {
  const items = cells.flatMap(scanJava);
  const [types, methods, body] = [collect(items, "type"), collect(items, "method"), collect(items, "body")];
  const userMainType = types.some((t) => MAIN_TYPE.test(t.head.replace(MODIFIER_PREFIX, "").trimStart()) && ENTRY_POINT.test(t.head));
  const userMainMethod = methods.some((m) => ENTRY_POINT.test(m.head));
  const classes = types.map((t) => t.text);
  const needsClass = !userMainType;
  const wrap = needsClass && !userMainMethod;
  const parts = [unique(collect(items, "import").map((i) => i.text)).join("\n"), classes.join("\n\n")];
  if (needsClass) parts.push(mainClass(methods, wrap, body));
  return parts.filter(Boolean).join("\n\n") + "\n";
}
