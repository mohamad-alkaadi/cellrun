import { matchingEnd, scanItems, skipSpace, type ItemRules } from "./block-items";
import { maskCSharp } from "./csharp-mask";

/** Category of a top-level C# item. */
export type CSharpItemKind = "using" | "assembly" | "type" | "method" | "body";

/** One top-level piece of a C# cell. */
export interface CSharpItem {
  kind: CSharpItemKind;
  text: string;
}

const MODIFIERS = /^(?:(?:public|private|protected|internal|static|abstract|sealed|partial|readonly|unsafe|file|new|ref|async|extern|override|virtual)\s+)+/;
const TYPE_KEYWORD = /^(?:class|struct|interface|enum|delegate|namespace|record\s+(?:class\s+|struct\s+)?[A-Za-z_@])/;
const USING_DIRECTIVE = /^(?:global\s+)?using\s+(?:static\s+)?(?:[A-Za-z_@][\w.@]*(?:<[^;()]*>)?|[A-Za-z_@]\w*\s*=[^;]*)\s*;/;
const STATEMENT_WORDS = new Set(["return", "new", "throw", "await", "else", "yield", "using", "var", "case", "goto", "delete", "typeof", "default", "lock", "checked", "unchecked"]);
const BLOCK_STATEMENT = /^(?:(?:if|for|foreach|while|do|switch|try|lock|using|unsafe|checked|unchecked|fixed)\b|\{)/;

const NOT_IN_SIGNATURE = /[=;{}]/;
const METHOD_BODY = /^(?:\{|=>|where\b)/;

const CS_RULES: ItemRules = {
  attrEnd(mask, i) {
    if (mask[i] !== "[") return i;
    const end = matchingEnd(mask, i);
    return /[A-Za-z_[]/.test(mask[skipSpace(mask, end)] ?? "") ? end : i;
  },
  isInner: (mask, i) => /^\[\s*(?:assembly|module)\s*:/.test(mask.slice(i, i + 20)),
  continues(mask, next, start) {
    const rest = mask.slice(skipSpace(mask, next), skipSpace(mask, next) + 8);
    if (/^(?:else\b|catch\b|finally\b|[.?;])/.test(rest)) return true;
    return /^while\b/.test(rest) && /^do\b/.test(mask.slice(start, start + 3));
  },
};

/**
 * True when a masked item is a method / local-function declaration.
 * @param head - Masked item text without leading modifiers.
 * @returns Whether it declares a method.
 */
function isMethod(head: string): boolean {
  let t = head;
  if (t.startsWith("(")) t = `T${t.slice(matchingEnd(t, 0))}`;
  const paren = t.indexOf("(");
  const sig = t.slice(0, paren);
  if (paren < 0 || NOT_IN_SIGNATURE.test(sig)) return false;
  const words = sig.trim().split(/\s+/);
  if (words.length < 2 || STATEMENT_WORDS.has(words[0])) return false;
  const after = t.slice(matchingEnd(t, paren)).trimStart();
  return METHOD_BODY.test(after);
}

function kindOf(head: string): CSharpItemKind {
  if (USING_DIRECTIVE.test(head)) return "using";
  const bare = head.replace(MODIFIERS, "");
  if (TYPE_KEYWORD.test(bare)) return "type";
  return isMethod(bare) ? "method" : "body";
}

/**
 * Splits C# source into top-level items: `using` directives, assembly
 * attributes, type declarations, methods (local functions) and statements.
 * @param src - Raw cell source.
 * @returns Items in source order; comments between items are dropped.
 */
export function scanCSharp(src: string): CSharpItem[] {
  return scanItems(src, maskCSharp(src), CS_RULES).map((raw) => {
    const kind = raw.inner ? "assembly" : kindOf(raw.head.trimStart());
    return { kind, text: raw.attrs + raw.text };
  });
}

/**
 * Whether a statement should get a trailing semicolon appended.
 * @param statement - A top-level statement item.
 * @returns False for `;`-terminated statements and closed control blocks.
 */
export function needsSemicolon(statement: string): boolean {
  if (statement.endsWith(";")) return false;
  const bare = statement.replace(/^(?:\[[^\]\n]*\]\s*)+/, "");
  return !(statement.endsWith("}") && BLOCK_STATEMENT.test(bare));
}
