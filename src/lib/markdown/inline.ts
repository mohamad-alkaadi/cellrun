import { safeHref } from "./safe-url";

/** Inline Markdown node. Emphasis nodes nest, so `**bold _and italic_**` renders both. */
export type Inline =
  | { kind: "text"; text: string }
  | { kind: "code"; text: string }
  | { kind: "strong"; children: Inline[] }
  | { kind: "em"; children: Inline[] }
  | { kind: "del"; children: Inline[] }
  | { kind: "link"; children: Inline[]; href: string }
  | { kind: "br" };

/** Groups: 1 code, 2 link/image text, 3 target, 4-5 bold, 6 strike, 7-8 italic, 9 bare URL, 10 escaped character. */
const INLINE_RE =
  /`([^`]+)`|!?\[([^\]]+)\]\(([^)\s]+)\)|\*\*(.+?)\*\*|__(.+?)__|~~(.+?)~~|\*(?!\s)(.+?)(?<!\s)\*|\b_(?!\s)(.+?)(?<!\s)_\b|(https?:\/\/[^\s<]*[^\s<.,;:!?)])|\\([\\`*_{}[\]()#+\-.!~>|])/g;

function nodeFor(m: RegExpMatchArray): Inline {
  if (m[1] !== undefined) return { kind: "code", text: m[1] };
  if (m[2] !== undefined) return linkNode(parseInline(m[2]), m[3]);
  if (m[9] !== undefined) return linkNode([{ kind: "text", text: m[9] }], m[9]);
  if (m[10] !== undefined) return { kind: "text", text: m[10] };
  const children = parseInline(m[4] ?? m[5] ?? m[6] ?? m[7] ?? m[8]);
  return { kind: m[4] ?? m[5] ? "strong" : m[6] ? "del" : "em", children };
}

function linkNode(children: Inline[], target: string): Inline {
  const href = safeHref(target);
  return href ? { kind: "link", children, href } : { kind: "text", text: children.map(plain).join("") };
}

function plain(node: Inline): string {
  if (node.kind === "text" || node.kind === "code") return node.text;
  return node.kind === "br" ? "\n" : node.children.map(plain).join("");
}

function parseLine(text: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const m of text.matchAll(INLINE_RE)) {
    if (m.index > last) out.push({ kind: "text", text: text.slice(last, m.index) });
    out.push(nodeFor(m));
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ kind: "text", text: text.slice(last) });
  return out;
}

/**
 * Parses inline Markdown (code, bold, italic, strikethrough, links, bare URLs, escapes) into nested nodes.
 * Whitespace is kept as written and every newline becomes a line break node.
 * @param text - A line or a paragraph of text.
 * @returns Inline nodes; links with unsafe protocols degrade to plain text.
 */
export function parseInline(text: string): Inline[] {
  return text.split("\n").flatMap((line, i) => (i === 0 ? parseLine(line) : [{ kind: "br" } as Inline, ...parseLine(line)]));
}
