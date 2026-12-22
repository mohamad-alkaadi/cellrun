/** Cookie that remembers editor preferences across visits (readable on the server, so no hydration mismatch). */
export const PREFS_COOKIE = "cellrun_editor";

/** User-facing editor preferences. */
export interface EditorPrefs {
  vim: boolean;
  lineNumbers: boolean;
  /** Insert matching closing brackets/quotes at an empty caret. */
  autoCloseBrackets: boolean;
  /** Open the autocomplete popup while typing. */
  suggestions: boolean;
}

/** Defaults for first-time users: standard editing, no line numbers, auto-close and suggestions on. */
export const DEFAULT_PREFS: EditorPrefs = { vim: false, lineNumbers: false, autoCloseBrackets: true, suggestions: true };

/**
 * Parses the cookie value (`vim=1&ln=0&cb=1&sg=1`); anything unknown or malformed falls back to the defaults.
 * @param value - Raw cookie value or undefined.
 * @returns Safe preferences.
 */
export function parsePrefs(value: string | undefined): EditorPrefs {
  const params = new URLSearchParams(typeof value === "string" ? value.slice(0, 64) : "");
  return {
    vim: params.get("vim") === "1",
    lineNumbers: params.get("ln") === "1",
    autoCloseBrackets: params.get("cb") !== "0",
    suggestions: params.get("sg") !== "0",
  };
}

/**
 * Serializes preferences into the cookie value.
 * @param prefs - Preferences to store.
 * @returns A value such as `vim=1&ln=0&cb=1&sg=1`.
 */
export function serializePrefs(prefs: EditorPrefs): string {
  const bit = (on: boolean): number => (on ? 1 : 0);
  return `vim=${bit(prefs.vim)}&ln=${bit(prefs.lineNumbers)}&cb=${bit(prefs.autoCloseBrackets)}&sg=${bit(prefs.suggestions)}`;
}

/**
 * Builds the `document.cookie` assignment string (one year, same-site, whole app).
 * @param prefs - Preferences to store.
 * @returns A cookie string.
 */
export function prefsCookie(prefs: EditorPrefs): string {
  return `${PREFS_COOKIE}=${encodeURIComponent(serializePrefs(prefs))}; Path=/; Max-Age=31536000; SameSite=Lax`;
}
