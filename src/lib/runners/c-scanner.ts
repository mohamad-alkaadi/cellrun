import { maskSource } from "./mask";

/** Category of a top-level C item. */
export type CItemKind = "directive" | "type" | "function" | "body";

/** One top-level piece of a C cell. */
export interface CItem {
  kind: CItemKind;
  text: string;
}

/** Language-specific rules that let one scanner serve C and C++. */
export interface CDialect {
  typeHead: RegExp;
  funcHead: RegExp;
  /** Rewrites a head before matching, e.g. strips `template<...>`. */
  normalize?: (head: string) => string;
  /** Heads whose closing brace ends the item without a `;` (namespaces). */
  braceOnly?: RegExp;
  /** Returns a kind for items that need no brace analysis (`using ...;`). */
  preClassify?: (code: string) => CItemKind | null;
  /** Extra check for brace-less prototypes; `literal` is true if the item had strings/comments. */
  protoOk?: (proto: string, literal: boolean) => boolean;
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

/** Dialect used for plain C. */
export const C_DIALECT: CDialect = { typeHead: TYPE_HEAD, funcHead: FUNC_HEAD };

function continuesAfterBrace(mask: string, rawHead: string, close: number, d: CDialect): number {
  const head = d.normalize ? d.normalize(rawHead) : rawHead;
  if (d.braceOnly?.test(head)) return close + 1;
  const rest = mask.slice(close + 1);
  const k = close + 1 + (rest.length - rest.trimStart().length);
  if (mask[k] === ";") return k + 1;
  const word = /^[A-Za-z_]\w*/.exec(mask.slice(k))?.[0];
  const typeLike = d.typeHead.test(head) || head.includes("=");
  const keep = typeLike || word === "else" || word === "catch" || (word === "while" && /^\s*do\b/.test(head));
  return keep ? -1 : close + 1;
}

function itemEnd(mask: string, start: number, d: CDialect): number {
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
    const end = depth === 0 ? continuesAfterBrace(mask, head, j, d) : -1;
    if (end !== -1) return end;
  }
  return mask.length;
}

function classifyPlain(code: string, literal: boolean, d: CDialect): CItemKind {
  const brace = code.indexOf("{");
  if (/^\s*typedef\b/.test(code)) return "type";
  if (brace === -1) {
    const proto = code.trim().replace(/;$/, "");
    const isProto = code.trim().endsWith(";") && d.funcHead.test(proto);
    return isProto && (d.protoOk?.(proto, literal) ?? true) ? "function" : "body";
  }
  const head = code.slice(0, brace);
  if (d.typeHead.test(head)) return "type";
  return d.funcHead.test(head) ? "function" : "body";
}

function classify(code: string, raw: string, d: CDialect): CItemKind {
  const pre = d.preClassify?.(code);
  if (pre) return pre;
  const text = d.normalize ? d.normalize(code) : code;
  const kind = classifyPlain(text, raw !== code, d);
  return kind === "body" && text !== code ? "type" : kind;
}

/**
 * Splits C-family source into classified top-level items.
 * @param src - Raw cell source.
 * @param dialect - Language rules (C by default).
 * @returns Items in source order; comments between items are dropped.
 */
export function scanWith(src: string, dialect: CDialect): CItem[] {
  const mask = maskSource(src);
  const items: CItem[] = [];
  let i = 0;
  while (i < mask.length) {
    if (/\s/.test(mask[i])) { i++; continue; }
    const directive = mask[i] === "#";
    const end = directive ? directiveEnd(mask, i) : itemEnd(mask, i, dialect);
    const kind = directive ? "directive" : classify(mask.slice(i, end), src.slice(i, end), dialect);
    items.push({ kind, text: src.slice(i, end).trim() });
    i = Math.max(end, i + 1);
  }
  return items;
}

/**
 * Splits C source into classified top-level items.
 * @param src - Raw cell source.
 * @returns Items in source order; comments between items are dropped.
 */
export function scanC(src: string): CItem[] {
  return scanWith(src, C_DIALECT);
}
