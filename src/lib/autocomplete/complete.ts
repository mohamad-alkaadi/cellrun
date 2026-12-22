import { symbolsForModules } from "./header-map";
import { findImports } from "./imports";
import { fuzzyScore } from "./match";
import { stdlibFor } from "./stdlib";
import { extractCellSymbols } from "./symbols";
import type { Candidate, CompletionOrigin, Language } from "./types";

/** Maximum number of suggestions returned to the editor. */
export const MAX_SUGGESTIONS = 50;

const TIER: Record<CompletionOrigin, number> = { cell: 30, import: 24, header: 18, stdlib: 6, keyword: 0 };

/** Per-cell memo: an unchanged cell is never re-scanned while typing in another one. */
export interface CellCache {
  symbols: Map<string, Candidate[]>;
  imports: Map<string, ReturnType<typeof findImports>>;
}

/** Creates an empty per-cell cache; create one per editor and language. */
export function createCellCache(): CellCache {
  return { symbols: new Map(), imports: new Map() };
}

function memo<T>(map: Map<string, T>, key: string, compute: () => T): T {
  const hit = map.get(key);
  if (hit !== undefined) return hit;
  if (map.size > 200) map.clear();
  const value = compute();
  map.set(key, value);
  return value;
}

/**
 * Removes duplicate labels, keeping the strongest origin for each.
 * @param candidates - Candidates in any order.
 * @returns One candidate per label.
 */
export function uniqueCandidates(candidates: Candidate[]): Candidate[] {
  const best = new Map<string, Candidate>();
  for (const c of candidates) {
    const prev = best.get(c.label);
    if (!prev || TIER[c.origin] > TIER[prev.origin]) best.set(c.label, c);
  }
  return Array.from(best.values());
}

/**
 * Builds every candidate for a notebook: cell symbols, named imports, header-unlocked symbols, stdlib and keywords.
 * @param sources - Source of all code cells.
 * @param language - Notebook language.
 * @param cache - Optional per-cell memo.
 * @returns Deduplicated candidates (unranked).
 */
export function collectCandidates(sources: string[], language: Language, cache: CellCache = createCellCache()): Candidate[] {
  const imps = sources.map((s) => memo(cache.imports, `${language}\0${s}`, () => findImports(s, language)));
  const cells = sources.flatMap((s) => memo(cache.symbols, `${language}\0${s}`, () => extractCellSymbols(s, language)));
  const named = imps.flatMap((i) => i.names).map((label): Candidate => ({ label, kind: "variable", origin: "import" }));
  const header = symbolsForModules(imps.flatMap((i) => i.modules), language).map((label): Candidate => ({ label, kind: "function", origin: "header" }));
  const lib = stdlibFor(language);
  const std = lib.symbols.map((label): Candidate => ({ label, kind: "function", origin: "stdlib" }));
  const kw = lib.keywords.map((label): Candidate => ({ label, kind: "keyword", origin: "keyword" }));
  return uniqueCandidates([...cells, ...named, ...header, ...std, ...kw]);
}

/**
 * Filters and ranks candidates for what the user typed using fuzzy matching.
 * @param query - Word before the cursor (e.g. "prn").
 * @param candidates - Output of `collectCandidates`.
 * @param limit - Maximum number of results.
 * @returns Best matches first, capped at `limit`.
 */
export function rankCandidates(query: string, candidates: Candidate[], limit = MAX_SUGGESTIONS): Candidate[] {
  const scored: { c: Candidate; score: number }[] = [];
  for (const c of candidates) {
    if (c.label === query) continue;
    const fuzzy = fuzzyScore(query, c.label);
    if (fuzzy !== null) scored.push({ c, score: fuzzy + TIER[c.origin] });
  }
  scored.sort((a, b) => b.score - a.score || a.c.label.localeCompare(b.c.label));
  return scored.slice(0, limit).map((s) => s.c);
}

/**
 * One-call completion: collects, filters and ranks suggestions for a typed word.
 * @param query - Word before the cursor.
 * @param sources - Source of all code cells.
 * @param language - Notebook language.
 * @param cache - Optional per-cell memo.
 * @returns Ranked, deduplicated, capped suggestions.
 */
export function complete(query: string, sources: string[], language: Language, cache?: CellCache): Candidate[] {
  return rankCandidates(query, collectCandidates(sources, language, cache));
}
