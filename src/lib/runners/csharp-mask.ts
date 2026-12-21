const PREFIX = /^[$@]{1,2}(?=")/;

/**
 * Replaces C# comments and string/char literal contents with spaces
 * (newlines are kept). Handles verbatim `@"..."`, interpolated `$"..."`
 * (including nested strings inside `{}` holes) and raw `"""..."""` strings.
 * @param src - C# source text.
 * @returns Masked copy of identical length.
 */
export function maskCSharp(src: string): string {
  const out = src.split("");
  let i = 0;
  while (i < src.length) {
    const end = csLiteralEnd(src, i);
    for (let k = i; k < end; k++) if (src[k] !== "\n") out[k] = " ";
    i = Math.max(end, i + 1);
  }
  return out.join("");
}

function csLiteralEnd(src: string, i: number): number {
  const c = src[i];
  if (c === "/" && src[i + 1] === "/") return lineEnd(src, i);
  if (c === "/" && src[i + 1] === "*") return blockEnd(src, i);
  if (c === "'") return charEnd(src, i);
  if (c === '"') return stringEnd(src, i, i, "");
  if ((c === "$" || c === "@") && (i === 0 || !/\w/.test(src[i - 1]))) {
    const prefix = PREFIX.exec(src.slice(i, i + 3))?.[0];
    return prefix ? stringEnd(src, i, i + prefix.length, prefix) : i;
  }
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

function charEnd(src: string, i: number): number {
  if (src[i + 1] === "\\") {
    const close = src.indexOf("'", i + 3);
    return close === -1 ? src.length : close + 1;
  }
  return src[i + 2] === "'" ? i + 3 : i;
}

function stringEnd(src: string, start: number, quoteAt: number, prefix: string): number {
  const run = /^"+/.exec(src.slice(quoteAt))?.[0].length ?? 1;
  if (run >= 3) return rawEnd(src, quoteAt, run);
  if (run === 2) return quoteAt + 2;
  const opts = { interp: prefix.includes("$"), verbatim: prefix.includes("@") };
  return Math.max(bodyEnd(src, quoteAt + 1, opts), start + 1);
}

function rawEnd(src: string, quoteAt: number, run: number): number {
  const close = src.indexOf('"'.repeat(run), quoteAt + run);
  if (close === -1) return src.length;
  let end = close + run;
  while (src[end] === '"') end++;
  return end;
}

function bodyEnd(src: string, from: number, opts: { interp: boolean; verbatim: boolean }): number {
  let j = from;
  while (j < src.length) {
    const c = src[j];
    if (c === '"' && opts.verbatim && src[j + 1] === '"') j += 2;
    else if (c === '"') return j + 1;
    else if (c === "\\" && !opts.verbatim) j += 2;
    else if (c === "{" && opts.interp) j = holeEnd(src, j);
    else if (c === "\n" && !opts.verbatim) return j;
    else j++;
  }
  return src.length;
}

function holeEnd(src: string, open: number): number {
  if (src[open + 1] === "{") return open + 2;
  let depth = 1;
  let k = open + 1;
  while (k < src.length && depth > 0) {
    const end = csLiteralEnd(src, k);
    if (end > k) { k = end; continue; }
    if (src[k] === "{") depth++;
    if (src[k] === "}") depth--;
    k++;
  }
  return k;
}
