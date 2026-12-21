import { maskSource } from "./mask";

/** Category of a top-level C item. */
export type CItemKind = "directive" | "type" | "function" | "body";

/** One top-level piece of a C cell. */
export interface CItem {
  kind: CItemKind;
  text: string;
}

const CONTROL = "if|for|while|switch|do|else|return|sizeof|case|goto";
const FUNC_HEAD = new RegExp(
  `^\\s*(?!(?:${CONTROL})\\b)(?:[A-Za-z_]\\w*[\\s*]+)+[A-Za-z_]\\w*\\s*\\([^=]*\\)\\s*$`,
);
const TYPE_HEAD = /^\s*(?:typedef|struct|union|enum)\b[^(=]*$/;

function directiveEnd(mask: string, i: number): number {
  let j = i;
  while (j < mask.length) {
    const nl = mask.indexOf("\n", j);
    if (nl === -1) return mask.length;
    if (mask[nl - 1] !== "\\") return nl;
    j = nl + 1;
  }
  return mask.length;
}

function continuesAfterBrace(mask: string, head: string, close: number): number {
  const rest = mask.slice(close + 1);
  const k = close + 1 + (rest.length - rest.trimStart().length);
  if (mask[k] === ";") return k + 1;
  const word = /^[A-Za-z_]\w*/.exec(mask.slice(k))?.[0];
  const typeLike = TYPE_HEAD.test(head) || head.includes("=");
  const keep = typeLike || word === "else" || (word === "while" && /^\s*do\b/.test(head));
  return keep ? -1 : close + 1;
}

function itemEnd(mask: string, start: number): number {
  let depth = 0;
  let head = "";
  for (let j = start; j < mask.length; j++) {
    const c = mask[j];
    if (c === "{" && depth === 0) head = mask.slice(start, j);
    if ("{([".includes(c)) depth++;
    if (")]".includes(c)) depth--;
    if (c === ";" && depth <= 0) return j + 1;
    if (c !== "}") continue;
    depth--;
    const end = depth === 0 ? continuesAfterBrace(mask, head, j) : -1;
    if (end !== -1) return end;
  }
  return mask.length;
}

function classify(code: string): CItemKind {
  const brace = code.indexOf("{");
  if (/^\s*typedef\b/.test(code)) return "type";
  if (brace === -1) {
    const proto = code.trim().replace(/;$/, "");
    return code.trim().endsWith(";") && FUNC_HEAD.test(proto) ? "function" : "body";
  }
  const head = code.slice(0, brace);
  if (TYPE_HEAD.test(head)) return "type";
  return FUNC_HEAD.test(head) ? "function" : "body";
}

/**
 * Splits C source into classified top-level items.
 * @param src - Raw cell source.
 * @returns Items in source order; comments between items are dropped.
 */
export function scanC(src: string): CItem[] {
  const mask = maskSource(src);
  const items: CItem[] = [];
  let i = 0;
  while (i < mask.length) {
    if (/\s/.test(mask[i])) { i++; continue; }
    const directive = mask[i] === "#";
    const end = directive ? directiveEnd(mask, i) : itemEnd(mask, i);
    const text = src.slice(i, end).trim();
    items.push({ kind: directive ? "directive" : classify(mask.slice(i, end)), text });
    i = Math.max(end, i + 1);
  }
  return items;
}
