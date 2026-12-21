import { safeHref } from "./safe-url";

/** Inline Markdown node. */
export type Inline =
  | { kind: "text"; text: string }
  | { kind: "code"; text: string }
  | { kind: "strong"; text: string }
  | { kind: "em"; text: string }
  | { kind: "link"; text: string; href: string };

/** Block Markdown node. */
export type Block =
  | { kind: "heading"; level: number; inlines: Inline[] }
  | { kind: "paragraph"; inlines: Inline[] }
  | { kind: "list"; items: Inline[][] }
  | { kind: "code"; text: string };

const INLINE_RE = /`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

function toInline(m: RegExpExecArray): Inline {
  if (m[1] !== undefined) return { kind: "code", text: m[1] };
  if (m[2] !== undefined) return { kind: "strong", text: m[2] };
  if (m[3] !== undefined) return { kind: "em", text: m[3] };
  const href = safeHref(m[5]);
  return href ? { kind: "link", text: m[4], href } : { kind: "text", text: m[4] };
}

/**
 * Parses inline Markdown (code, bold, italic, links) into plain nodes.
 * @param text - One line or paragraph of text.
 * @returns Inline nodes; links with unsafe protocols degrade to text.
 */
export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const m of text.matchAll(INLINE_RE)) {
    if (m.index > last) out.push({ kind: "text", text: text.slice(last, m.index) });
    out.push(toInline(m as unknown as RegExpExecArray));
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ kind: "text", text: text.slice(last) });
  return out;
}

function takeFence(lines: string[], start: number): [Block, number] {
  let end = start + 1;
  while (end < lines.length && !lines[end].startsWith("```")) end++;
  return [{ kind: "code", text: lines.slice(start + 1, end).join("\n") }, end + 1];
}

function takeList(lines: string[], start: number): [Block, number] {
  const items: Inline[][] = [];
  let i = start;
  while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
    items.push(parseInline(lines[i].replace(/^\s*[-*]\s+/, "")));
    i++;
  }
  return [{ kind: "list", items }, i];
}

function takeParagraph(lines: string[], start: number): [Block, number] {
  let i = start;
  const parts: string[] = [];
  while (i < lines.length && lines[i].trim() !== "" && !/^(#{1,6}\s|```|\s*[-*]\s)/.test(lines[i])) {
    parts.push(lines[i].trim());
    i++;
  }
  return [{ kind: "paragraph", inlines: parseInline(parts.join(" ")) }, Math.max(i, start + 1)];
}

function takeBlock(lines: string[], i: number): [Block, number] {
  const heading = /^(#{1,6})\s+(.*)$/.exec(lines[i]);
  if (heading) return [{ kind: "heading", level: heading[1].length, inlines: parseInline(heading[2]) }, i + 1];
  if (lines[i].startsWith("```")) return takeFence(lines, i);
  if (/^\s*[-*]\s+/.test(lines[i])) return takeList(lines, i);
  return takeParagraph(lines, i);
}

/**
 * Parses a small safe Markdown subset into a block tree (no HTML is produced).
 * @param source - Markdown cell source.
 * @returns Block nodes for the renderer.
 */
export function parseMarkdown(source: string): Block[] {
  const lines = source.split("\n");
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    if (lines[i].trim() === "") { i++; continue; }
    const [block, next] = takeBlock(lines, i);
    blocks.push(block);
    i = next;
  }
  return blocks;
}
