/** One top-level piece of a brace-and-semicolon language cell. */
export interface RawItem {
  /** Attribute text that precedes the item (one attribute per line). */
  attrs: string;
  /** The item's source, without its attributes. */
  text: string;
  /** The item's masked source (comments and literal contents blanked). */
  head: string;
  /** True for a free-standing crate/assembly-level attribute. */
  inner: boolean;
}

/** Language-specific hooks for `scanItems`. */
export interface ItemRules {
  /** Returns the end index of an attribute starting at `i`, or `i` when there is none. */
  attrEnd(mask: string, i: number): number;
  /** True when the attribute at `i` applies to the whole crate/assembly. */
  isInner(mask: string, i: number): boolean;
  /** True when the item continues after a `}` that closes at index `next - 1`. */
  continues(mask: string, next: number, start: number): boolean;
}

/**
 * Returns the index just past the bracket that closes the opener at `open`.
 * @param mask - Masked source.
 * @param open - Index of an opening `[`, `(` or `{`.
 * @returns Index after the matching closer, or the source length when unbalanced.
 */
export function matchingEnd(mask: string, open: number): number {
  let depth = 0;
  for (let j = open; j < mask.length; j++) {
    if ("{([".includes(mask[j])) depth++;
    if ("})]".includes(mask[j]) && --depth === 0) return j + 1;
  }
  return mask.length;
}

function itemEnd(mask: string, start: number, rules: ItemRules): number {
  let depth = 0;
  for (let j = start; j < mask.length; j++) {
    const c = mask[j];
    if ("{([".includes(c)) depth++;
    else if ("})]".includes(c)) depth--;
    if (depth > 0) continue;
    if (c === ";") return j + 1;
    if (c === "}" && !rules.continues(mask, j + 1, start)) return j + 1;
  }
  return mask.length;
}

/**
 * Splits source into top-level items ending at a depth-0 `;` or a closing `}`.
 * @param src - Raw cell source.
 * @param mask - Same-length masked copy of `src`.
 * @param rules - Language hooks for attributes and block continuation.
 * @returns Items in source order; comments between items are dropped.
 */
export function scanItems(src: string, mask: string, rules: ItemRules): RawItem[] {
  const items: RawItem[] = [];
  let attrs = "";
  let i = 0;
  while (i < mask.length) {
    if (/\s/.test(mask[i])) { i++; continue; }
    const attrEnd = rules.attrEnd(mask, i);
    if (attrEnd > i) {
      const text = src.slice(i, attrEnd);
      if (rules.isInner(mask, i)) items.push({ attrs: "", text, head: "", inner: true });
      else attrs += `${text}\n`;
      i = attrEnd;
      continue;
    }
    const end = itemEnd(mask, i, rules);
    items.push({ attrs, text: src.slice(i, end).trim(), head: mask.slice(i, end), inner: false });
    attrs = "";
    i = Math.max(end, i + 1);
  }
  return items;
}

/**
 * Index of the next non-whitespace character at or after `from`.
 * @param mask - Masked source.
 * @param from - Start index.
 * @returns The index, or the source length when only whitespace remains.
 */
export function skipSpace(mask: string, from: number): number {
  let j = from;
  while (j < mask.length && /\s/.test(mask[j])) j++;
  return j;
}
