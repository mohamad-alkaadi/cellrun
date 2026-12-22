/** One piece of a shortcut label: a keycap, or plain text between caps ("+", "/", "or", a space). */
export interface KeyToken {
  kind: "key" | "text";
  text: string;
}

const CONNECTORS = new Set(["/", "or", "then"]);

function wordTokens(word: string): KeyToken[] {
  if (CONNECTORS.has(word)) return [{ kind: "text", text: word }];
  return word.split("+").filter(Boolean).flatMap((part, i): KeyToken[] => {
    const key: KeyToken = { kind: "key", text: part };
    return i === 0 ? [key] : [{ kind: "text", text: "+" }, key];
  });
}

/**
 * Splits a catalog label such as `Ctrl+M A / B` into keycaps and connector text.
 * Concatenating every token's text gives back the original label.
 * @param keys - Shortcut label.
 * @returns Tokens in display order.
 */
export function tokenizeKeys(keys: string): KeyToken[] {
  return keys.split(/\s+/).flatMap((word, i): KeyToken[] => {
    const tokens = wordTokens(word);
    return i === 0 ? tokens : [{ kind: "text", text: " " }, ...tokens];
  });
}
