/** Options for languages whose literals differ from C/JS defaults. */
export interface MaskOptions {
  /** Treat backslashes inside backtick strings as plain characters (Go raw strings). */
  rawBackticks?: boolean;
  /** Keep the opening and closing quote characters, blanking only the contents. */
  keepQuotes?: boolean;
  /** Also blank newlines inside multi-line literals and block comments. */
  blankNewlines?: boolean;
}

/**
 * Replaces comments and string/char/template literal contents with spaces,
 * keeping the same length so indices map onto the original source.
 * @param src - Source text in a C-like language.
 * @param options - Optional literal-handling switches (defaults match C/JS).
 * @returns Masked copy of identical length.
 */
export function maskSource(src: string, options: MaskOptions = {}): string {
  const out = src.split("");
  let i = 0;
  while (i < src.length) {
    const end = skipLiteral(src, i, options.rawBackticks === true);
    for (let k = i; k < end; k++) if (options.blankNewlines || src[k] !== "\n") out[k] = " ";
    if (options.keepQuotes) restoreQuotes(src, out, i, end);
    i = end > i ? end : i + 1;
  }
  return out.join("");
}

function restoreQuotes(src: string, out: string[], start: number, end: number): void {
  const quote = src[start];
  if (quote !== '"' && quote !== "'" && quote !== "`") return;
  out[start] = quote;
  if (end - start >= 2 && src[end - 1] === quote) out[end - 1] = quote;
}

function skipLiteral(src: string, i: number, raw: boolean): number {
  const c = src[i];
  if (c === "/" && src[i + 1] === "/") return lineEnd(src, i);
  if (c === "/" && src[i + 1] === "*") return blockEnd(src, i);
  if (c === '"' || c === "'" || c === "`") return quoteEnd(src, i, c, raw);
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

function quoteEnd(src: string, i: number, quote: string, raw: boolean): number {
  let j = i + 1;
  while (j < src.length && src[j] !== quote) {
    if (src[j] === "\\" && !(raw && quote === "`")) j++;
    if (src[j] === "\n" && quote !== "`") return j;
    j++;
  }
  return Math.min(j + 1, src.length);
}
