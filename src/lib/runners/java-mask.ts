/**
 * Replaces Java comments and string, char and text-block literal contents with
 * spaces (newlines are kept) so brace and keyword scans never see literal text.
 * @param src - Java source text.
 * @returns Masked copy of identical length.
 */
export function maskJava(src: string): string {
  const out = src.split("");
  let i = 0;
  while (i < src.length) {
    const end = literalEnd(src, i);
    for (let k = i; k < end; k++) if (src[k] !== "\n") out[k] = " ";
    i = Math.max(end, i + 1);
  }
  return out.join("");
}

function literalEnd(src: string, i: number): number {
  const c = src[i];
  if (c === "/" && src[i + 1] === "/") return lineEnd(src, i);
  if (c === "/" && src[i + 1] === "*") return blockEnd(src, i);
  if (c === '"' && src.startsWith('"""', i)) return textBlockEnd(src, i);
  return c === '"' || c === "'" ? quotedEnd(src, i, c) : i;
}

function lineEnd(src: string, i: number): number {
  const nl = src.indexOf("\n", i);
  return nl === -1 ? src.length : nl;
}

function blockEnd(src: string, i: number): number {
  const close = src.indexOf("*/", i + 2);
  return close === -1 ? src.length : close + 2;
}

function quotedEnd(src: string, i: number, quote: string): number {
  let j = i + 1;
  while (j < src.length && src[j] !== quote) {
    if (src[j] === "\n") return j;
    j += src[j] === "\\" ? 2 : 1;
  }
  return Math.min(j + 1, src.length);
}

function textBlockEnd(src: string, i: number): number {
  let j = i + 3;
  while (j < src.length && !src.startsWith('"""', j)) j += src[j] === "\\" ? 2 : 1;
  return Math.min(j + 3, src.length);
}
