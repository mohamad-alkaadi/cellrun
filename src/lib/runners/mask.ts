/**
 * Replaces comments and string/char/template literal contents with spaces,
 * keeping the same length so indices map onto the original source.
 * @param src - Source text in a C-like language.
 * @returns Masked copy of identical length.
 */
export function maskSource(src: string): string {
  const out = src.split("");
  let i = 0;
  while (i < src.length) {
    const end = skipLiteral(src, i);
    for (let k = i; k < end; k++) if (src[k] !== "\n") out[k] = " ";
    i = end > i ? end : i + 1;
  }
  return out.join("");
}

function skipLiteral(src: string, i: number): number {
  const c = src[i];
  if (c === "/" && src[i + 1] === "/") return lineEnd(src, i);
  if (c === "/" && src[i + 1] === "*") return blockEnd(src, i);
  if (c === '"' || c === "'" || c === "`") return quoteEnd(src, i, c);
  return i;
}

function lineEnd(src: string, i: number): number {
  const nl = src.indexOf("\n", i);
  return nl === -1 ? src.length : nl;
}

function blockEnd(src: string, i: number): number {
  const close = src.indexOf("*/", i + 2);
  return close === -1 ? src.length : close + 2;
}

function quoteEnd(src: string, i: number, quote: string): number {
  let j = i + 1;
  while (j < src.length && src[j] !== quote) {
    if (src[j] === "\\") j++;
    if (src[j] === "\n" && quote !== "`") return j;
    j++;
  }
  return Math.min(j + 1, src.length);
}
