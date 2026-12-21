import { matchingEnd, scanItems, skipSpace, type ItemRules } from "./block-items";
import { maskJava } from "./java-mask";

/** Category of a top-level Java item. */
export type JavaItemKind = "import" | "package" | "type" | "method" | "body";

/** One top-level piece of a Java cell. */
export interface JavaItem {
  kind: JavaItemKind;
  /** Source text, including attached annotations. */
  text: string;
  /** Masked copy of the item (comments and literal contents blanked). */
  head: string;
}

const MODIFIERS = /^(?:(?:public|private|protected|static|abstract|final|sealed|non-sealed|strictfp)\s+)+/;
const TYPE_KEYWORD = /^(?:class|interface|enum|@interface|record\s+[A-Za-z_$][\w$]*\s*[(<])/;
const IMPORT = /^import\s+(?:static\s+|module\s+)?[A-Za-z_$][\w$.]*(?:\.\*)?\s*;/;
const PACKAGE = /^package\s+[A-Za-z_$][\w$.]*\s*;/;
const NOT_IN_SIGNATURE = /[=;{}]/;
const METHOD_BODY = /^(?:throws\s[^;{}()=]*)?\{/;
const NOT_A_RETURN_TYPE = new Set(["return", "new", "throw", "else", "do", "assert", "yield", "case", "try", "if", "for", "while", "switch"]);

const JAVA_RULES: ItemRules = {
  attrEnd(mask, i) {
    if (mask[i] !== "@" || /^@\s*interface\b/.test(mask.slice(i, i + 20))) return i;
    const name = /^@\s*[A-Za-z_$][\w$.]*/.exec(mask.slice(i))?.[0];
    if (!name) return i;
    const at = i + name.length;
    return mask[at] === "(" ? matchingEnd(mask, at) : at;
  },
  isInner: () => false,
  continues(mask, next, start) {
    const rest = mask.slice(skipSpace(mask, next), skipSpace(mask, next) + 8);
    if (/^(?:else\b|catch\b|finally\b|[.?;,)])/.test(rest)) return true;
    return /^while\b/.test(rest) && /^do\b/.test(mask.slice(start, start + 3));
  },
};

/** True when a masked item is a method declaration with a body. */
function isMethod(head: string): boolean {
  const paren = head.indexOf("(");
  const sig = paren < 0 ? "" : head.slice(0, paren);
  if (paren < 0 || NOT_IN_SIGNATURE.test(sig)) return false;
  const words = sig.trim().split(/\s+/);
  if (words.length < 2 || NOT_A_RETURN_TYPE.has(words[0])) return false;
  return METHOD_BODY.test(head.slice(matchingEnd(head, paren)).trimStart());
}

function kindOf(head: string): JavaItemKind {
  if (IMPORT.test(head)) return "import";
  if (PACKAGE.test(head)) return "package";
  const bare = head.replace(MODIFIERS, "");
  if (TYPE_KEYWORD.test(bare)) return "type";
  return isMethod(bare) ? "method" : "body";
}

/**
 * Removes `public` from a top-level type so several types can share `Main.java`.
 * A type literally named `Main` keeps it (the file is named after it).
 * @param text - A type declaration (annotations are not included).
 * @returns The declaration without a `public` modifier.
 */
export function stripPublic(text: string): string {
  const prefix = MODIFIERS.exec(text)?.[0] ?? "";
  const name = /^(?:class|interface|enum|record|@interface)\s+([\w$]+)/.exec(text.slice(prefix.length).trimStart().replace(/^@\s+/, "@"))?.[1];
  if (name === "Main") return text;
  return prefix.replace(/\bpublic\s+/, "") + text.slice(prefix.length);
}

/**
 * Splits Java source into top-level items: imports, type declarations,
 * methods and statements. A `package` line is reported so callers can drop it.
 * @param src - Raw cell source.
 * @returns Items in source order; comments between items are dropped.
 */
export function scanJava(src: string): JavaItem[] {
  return scanItems(src, maskJava(src), JAVA_RULES).map((raw) => {
    const kind = kindOf(raw.head.trimStart());
    const text = kind === "type" ? stripPublic(raw.text) : raw.text;
    return { kind, text: raw.attrs + text, head: raw.attrs + raw.head };
  });
}

/**
 * Whether a statement should get a trailing semicolon appended.
 * @param statement - A statement item.
 * @returns False for `;`-terminated statements and closed control blocks.
 */
export function needsSemicolon(statement: string): boolean {
  if (statement.endsWith(";")) return false;
  const bare = statement.replace(/^(?:@\w+(?:\([^)]*\))?\s*)+/, "");
  return !(statement.endsWith("}") && /^(?:(?:if|for|while|do|switch|try|synchronized)\b|\{|\w+\s*:\s*(?:for|while|do)\b)/.test(bare));
}
