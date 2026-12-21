import { matchingEnd, scanItems, skipSpace, type ItemRules } from "./block-items";
import { maskRust } from "./rust-mask";

/** Category of a top-level Rust item. */
export type RustItemKind = "crate" | "use" | "decl" | "body";

/** One top-level piece of a Rust cell. */
export interface RustItem {
  kind: RustItemKind;
  text: string;
}

const VISIBILITY = /^pub(?:\s*\([^)]*\))?\s+/;
const SIMPLE_DECL = /^(?:mod|type|struct|enum|trait|impl|fn|static|extern|macro_rules\s*!|union\s+\w)/;
const MODIFIED_DECL = /^(?:unsafe|async)\s+(?:extern\s+)?(?:fn|impl|trait|extern)\b/;
const CONTINUATION = /^(?:else\b|[.?;])/;

const RUST_RULES: ItemRules = {
  attrEnd(mask, i) {
    if (mask[i] !== "#") return i;
    const open = skipSpace(mask, i + (mask[i + 1] === "!" ? 2 : 1));
    return mask[open] === "[" ? matchingEnd(mask, open) : i;
  },
  isInner: (mask, i) => mask[i + 1] === "!",
  continues: (mask, next) => CONTINUATION.test(mask.slice(skipSpace(mask, next), skipSpace(mask, next) + 5)),
};

function kindOf(head: string): RustItemKind {
  const t = head.replace(VISIBILITY, "");
  if (/^use\b/.test(t) || /^extern\s+crate\b/.test(t)) return "use";
  const isConst = /^const\b/.test(t) && !/^const\s*\{/.test(t);
  return isConst || SIMPLE_DECL.test(t) || MODIFIED_DECL.test(t) ? "decl" : "body";
}

/**
 * Splits Rust source into top-level items: crate attributes, `use`/`extern crate`,
 * hoistable declarations, and statements that belong inside `fn main`.
 * @param src - Raw cell source.
 * @returns Items in source order; comments between items are dropped.
 */
export function scanRust(src: string): RustItem[] {
  return scanItems(src, maskRust(src), RUST_RULES).map((raw) => {
    const text = raw.attrs + raw.text;
    return { kind: raw.inner ? "crate" : kindOf(raw.head.trimStart()), text };
  });
}
