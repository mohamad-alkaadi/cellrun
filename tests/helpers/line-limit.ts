/** Counts the longest function-like block (by brace matching) in source text. */
export function longestBlock(source: string): number {
  const lines = source.split("\n");
  let longest = 0;
  lines.forEach((line, i) => {
    if (!/(function\s+\w+|=>\s*\{|\)\s*\{)\s*$|^\s*(export\s+)?(async\s+)?function\b/.test(line)) return;
    if (/^\s*(if|for|while|switch|else|try|catch|finally)\b/.test(line.trim())) return;
    let depth = 0;
    for (let j = i; j < lines.length; j++) {
      depth += (lines[j].match(/\{/g) ?? []).length - (lines[j].match(/\}/g) ?? []).length;
      if (depth <= 0 && j > i) { longest = Math.max(longest, j - i + 1); break; }
    }
  });
  return longest;
}
