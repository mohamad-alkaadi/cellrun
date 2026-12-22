import type { Language, SymbolKind } from "./types";

/** One extraction rule: a regex run over masked source; `name` is the capture group holding the identifier(s). */
export interface Rule {
  re: RegExp;
  kind: SymbolKind;
  name: number;
  /** Capture group with a parameter list. */
  params?: number;
  /** The name group may hold several comma-separated names. */
  list?: boolean;
  /** Reject a match when this capture group holds a non-type word (e.g. `return x;`). */
  typeGroup?: number;
}

const ID = "[A-Za-z_][\\w]*";
const JSID = "[A-Za-z_$][\\w$]*";

/** Words that look like a declaration's type token but are not (C-family). */
export const NOT_TYPES = new Set([
  "return", "else", "case", "goto", "delete", "new", "throw", "sizeof", "typedef", "using", "namespace", "break",
  "continue", "do", "in", "is", "as", "yield", "await", "typeof", "extends", "implements", "import", "package", "out",
]);

/** Call-like words that precede `(…) {` but never define a function. */
export const NOT_FUNCTIONS = new Set([
  "if", "for", "while", "switch", "catch", "return", "sizeof", "using", "lock", "fixed", "foreach", "function", "synchronized",
  "else", "do", "with", "typeof", "when", "elseif", "defined", "match", "loop", "unless",
]);

const cFunction: Rule = { re: new RegExp(`\\b(${ID})\\s*\\(([^()]*)\\)\\s*(?:const\\s*)?(?:noexcept\\s*)?\\{`, "g"), kind: "function", name: 1, params: 2 };
const cVariable: Rule = { re: new RegExp(`\\b(${ID})[\\s*&]+(${ID})\\s*(?==|;|\\[|,)`, "g"), kind: "variable", name: 2, typeGroup: 1 };
const cTypes: Rule[] = [
  { re: new RegExp(`\\b(?:struct|union|enum|class)\\s+(${ID})`, "g"), kind: "type", name: 1 },
  { re: new RegExp(`\\btypedef\\b[^;{]*?\\b(${ID})\\s*;`, "g"), kind: "type", name: 1 },
  { re: new RegExp(`\\}\\s*(${ID})\\s*;`, "g"), kind: "type", name: 1 },
  { re: new RegExp(`^[ \\t]*#[ \\t]*define[ \\t]+(${ID})`, "gm"), kind: "constant", name: 1 },
];
const cppExtra: Rule[] = [
  { re: new RegExp(`\\busing\\s+(${ID})\\s*=`, "g"), kind: "type", name: 1 },
  { re: new RegExp(`\\bnamespace\\s+(${ID})`, "g"), kind: "module", name: 1 },
];

const javaLike = (types: string): Rule[] => [
  { re: new RegExp(`\\b(${ID})\\s*(?:<[^<>()]*>)?\\s*\\(([^()]*)\\)\\s*(?:throws\\s+[\\w.,\\s]+)?(?:where [^{]*)?(?:\\{|=>)`, "g"), kind: "function", name: 1, params: 2 },
  { re: new RegExp(`\\b(${ID})(?:<[^<>;=()]*>)?(?:\\[\\])*\\??\\s+(${ID})\\s*(?==|;|,|\\)|:|\\bin\\b)`, "g"), kind: "variable", name: 2, typeGroup: 1 },
  { re: new RegExp(`\\b(?:${types})\\s+(${ID})`, "g"), kind: "type", name: 1 },
];

const jsLike: Rule[] = [
  { re: new RegExp(`\\bfunction\\s*\\*?\\s*(${JSID})\\s*(?:<[^<>]*>)?\\s*\\(([^()]*)\\)`, "g"), kind: "function", name: 1, params: 2 },
  { re: new RegExp(`^[ \\t]*(?:(?:async|static|get|set|public|private|protected)\\s+)*(${JSID})\\s*\\(([^()]*)\\)\\s*(?::[^{;=]+)?\\{`, "gm"), kind: "function", name: 1, params: 2 },
  { re: /\(([^()]*)\)\s*=>/g, kind: "variable", name: 0, params: 1 },
  { re: new RegExp(`\\b(?:const|let|var)\\s+(${JSID})`, "g"), kind: "variable", name: 1 },
  { re: /\b(?:const|let|var)\s*[{[]([^}\]=]*)[}\]]/g, kind: "variable", name: 1, list: true },
  { re: new RegExp(`\\b(?:class|interface|enum|type|namespace)\\s+(${JSID})`, "g"), kind: "type", name: 1 },
];

const goRules: Rule[] = [
  { re: new RegExp(`\\bfunc\\s+(?:\\([^)]*\\)\\s*)?(${ID})\\s*(?:\\[[^\\]]*\\])?\\s*\\(([^()]*)\\)`, "g"), kind: "function", name: 1, params: 2 },
  { re: new RegExp(`\\b(?:var|const)\\s+(${ID}(?:\\s*,\\s*${ID})*)`, "g"), kind: "variable", name: 1, list: true },
  { re: new RegExp(`(${ID}(?:\\s*,\\s*${ID})*)\\s*:=`, "g"), kind: "variable", name: 1, list: true },
  { re: new RegExp(`\\btype\\s+(${ID})`, "g"), kind: "type", name: 1 },
];

const rustRules: Rule[] = [
  { re: new RegExp(`\\bfn\\s+(${ID})\\s*(?:<[^()]*?>)?\\s*\\(([^()]*)\\)`, "g"), kind: "function", name: 1, params: 2 },
  { re: new RegExp(`\\b(?:let|const|static)\\s+(?:mut\\s+)?(${ID})`, "g"), kind: "variable", name: 1 },
  { re: new RegExp(`\\b(?:struct|enum|trait|type|mod|union)\\s+(${ID})`, "g"), kind: "type", name: 1 },
  { re: new RegExp(`\\bmacro_rules!\\s*(${ID})`, "g"), kind: "function", name: 1 },
];

/** Extraction rules per language. */
export const RULES: Record<Language, Rule[]> = {
  c: [cFunction, cVariable, ...cTypes],
  cpp: [cFunction, cVariable, ...cTypes, ...cppExtra],
  go: goRules,
  rust: rustRules,
  csharp: javaLike("class|struct|interface|enum|record|delegate|namespace"),
  java: javaLike("class|interface|enum|record"),
  javascript: jsLike,
  typescript: jsLike,
};
