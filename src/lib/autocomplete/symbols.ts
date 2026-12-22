import { maskFor } from "./masked";
import { NOT_FUNCTIONS, NOT_TYPES, RULES, type Rule } from "./symbol-rules";
import type { Candidate, Language } from "./types";

/** Upper bound of symbols taken from one cell, so pathological cells stay cheap. */
export const MAX_SYMBOLS_PER_CELL = 400;

const IDENT = /[A-Za-z_$][\w$]*/g;

/** Splits a comma list of names, keeping `a: b` renames on the right-hand name. */
function listNames(text: string): string[] {
  return text.split(",").flatMap((part) => {
    const rename = part.split(":").pop() ?? "";
    return rename.match(IDENT)?.slice(0, 1) ?? [];
  });
}

/** Picks the parameter names out of a parameter list (`int a, char *b`, `x: i32`, `a, b int`). */
function paramNames(text: string, language: Language): string[] {
  return text.split(",").flatMap((seg) => {
    const ids = seg.split(/[:=]/)[0].match(IDENT) ?? [];
    const pick = language === "go" ? ids[0] : ids[ids.length - 1];
    return pick ? [pick] : [];
  });
}

/** Names captured by one regex match, honoring the rule flags. */
function namesOf(m: RegExpExecArray, rule: Rule, language: Language): string[] {
  if (rule.typeGroup && NOT_TYPES.has(m[rule.typeGroup])) return [];
  if (rule.kind === "function" && NOT_FUNCTIONS.has(m[rule.name])) return [];
  const own = rule.name ? (rule.list ? listNames(m[rule.name]) : [m[rule.name]]) : [];
  const params = rule.params ? paramNames(m[rule.params] ?? "", language) : [];
  return [...own, ...params];
}

function applyRule(masked: string, rule: Rule, language: Language): Candidate[] {
  const out: Candidate[] = [];
  for (const m of masked.matchAll(rule.re)) {
    for (const label of namesOf(m, rule, language)) out.push({ label, kind: rule.kind, origin: "cell" });
  }
  return out;
}

/**
 * Extracts identifiers defined in one cell: functions, variables, parameters and types.
 * Comments and string contents are masked first so words inside them never count.
 * @param source - Cell source.
 * @param language - Notebook language.
 * @returns Candidates (may contain duplicates; use `uniqueCandidates`).
 */
export function extractCellSymbols(source: string, language: Language): Candidate[] {
  const masked = maskFor(source, language);
  const found = RULES[language].flatMap((rule) => applyRule(masked, rule, language));
  return found.slice(0, MAX_SYMBOLS_PER_CELL);
}

/**
 * Extracts defined identifiers from every code cell of a notebook.
 * @param sources - Source text of all code cells.
 * @param language - Notebook language.
 * @returns Candidates from all cells (may contain duplicates).
 */
export function extractSymbols(sources: string[], language: Language): Candidate[] {
  return sources.flatMap((source) => extractCellSymbols(source, language));
}
