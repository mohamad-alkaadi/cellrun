const RAW_OPEN = /b?r(#*)"/y;

/**
 * Replaces Rust comments and string/char literal contents with spaces
 * (newlines are kept), so brace and keyword scanning cannot be fooled.
 * Handles nested block comments, raw strings `r#"..."#`, byte strings,
 * char literals and lifetimes (`'a` is not a literal).
 * @param src - Rust source text.
 * @returns Masked copy of identical length.
 */
export function maskRust(src: string): string {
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
  if (c === '"') return stringEnd(src, i);
  if (c === "'") return charEnd(src, i);
  if (c === "r" || c === "b") return rawEnd(src, i);
  return i;
}

function lineEnd(src: string, i: number): number {
  const nl = src.indexOf("\n", i);
  return nl === -1 ? src.length : nl;
}

function blockEnd(src: string, i: number): number {
  let depth = 0;
  let j = i;
  while (j < src.length) {
    if (src.startsWith("/*", j)) { depth++; j += 2; }
    else if (src.startsWith("*/", j)) { depth--; j += 2; if (depth === 0) return j; }
    else j++;
  }
  return src.length;
}

function stringEnd(src: string, i: number): number {
  let j = i + 1;
  while (j < src.length && src[j] !== '"') j += src[j] === "\\" ? 2 : 1;
  return Math.min(j + 1, src.length);
}

function rawEnd(src: string, i: number): number {
  if (i > 0 && /\w/.test(src[i - 1])) return i;
  RAW_OPEN.lastIndex = i;
  const open = RAW_OPEN.exec(src);
  if (!open) return i;
  const close = `"${open[1]}`;
  const at = src.indexOf(close, i + open[0].length);
  return at === -1 ? src.length : at + close.length;
}

function charEnd(src: string, i: number): number {
  if (src[i + 1] === "\\") {
    const close = src.indexOf("'", i + 3);
    return close === -1 ? src.length : close + 1;
  }
  const width = (src.codePointAt(i + 1) ?? 0) > 0xffff ? 2 : 1;
  return src[i + 1 + width] === "'" ? i + 2 + width : i;
}
