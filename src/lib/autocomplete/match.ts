/** Gap/boundary bonus for matching `query[qi]` at `label[li]`. */
function charBonus(label: string, li: number, run: number): number {
  const prev = label[li - 1] ?? "";
  const boundary = li === 0 || prev === "_" || (prev >= "a" && prev <= "z" && label[li] >= "A" && label[li] <= "Z");
  return 1 + run * 2 + (boundary ? 6 : 0);
}

/**
 * Scores a fuzzy (subsequence) match of `query` inside `label`, case-insensitively.
 * @param query - What the user typed (e.g. "prn").
 * @param label - Candidate text (e.g. "printf").
 * @returns A positive score (higher is better), or null when `query` is not a subsequence of `label`.
 */
export function fuzzyScore(query: string, label: string): number | null {
  if (query === "") return 0;
  const q = query.toLowerCase();
  const l = label.toLowerCase();
  let qi = 0;
  let run = 0;
  let score = 0;
  for (let li = 0; li < l.length && qi < q.length; li++) {
    if (l[li] !== q[qi]) {
      run = 0;
      continue;
    }
    score += charBonus(label, li, run);
    run++;
    qi++;
  }
  if (qi < q.length) return null;
  return score + prefixBonus(q, l) - Math.min(label.length - query.length, 20) * 0.1;
}

/** Large bonus for exact and prefix matches so they beat scattered subsequences. */
function prefixBonus(q: string, l: string): number {
  if (l === q) return 60;
  return l.startsWith(q) ? 40 : 0;
}
