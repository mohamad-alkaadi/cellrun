/** Cookie that remembers editor preferences across visits (readable on the server, so no hydration mismatch). */
export const PREFS_COOKIE = "cellrun_editor";

/** User-facing editor preferences. */
export interface EditorPrefs {
  vim: boolean;
  lineNumbers: boolean;
}

/** Defaults for first-time users: standard editing, no line numbers. */
export const DEFAULT_PREFS: EditorPrefs = { vim: false, lineNumbers: false };

/**
 * Parses the cookie value (`vim=1&ln=0`); anything unknown or malformed falls back to the defaults.
 * @param value - Raw cookie value or undefined.
 * @returns Safe preferences.
 */
export function parsePrefs(value: string | undefined): EditorPrefs {
  const params = new URLSearchParams(typeof value === "string" ? value.slice(0, 64) : "");
  return { vim: params.get("vim") === "1", lineNumbers: params.get("ln") === "1" };
}

/**
 * Serializes preferences into the cookie value.
 * @param prefs - Preferences to store.
 * @returns A value such as `vim=1&ln=0`.
 */
export function serializePrefs(prefs: EditorPrefs): string {
  return `vim=${prefs.vim ? 1 : 0}&ln=${prefs.lineNumbers ? 1 : 0}`;
}

/**
 * Builds the `document.cookie` assignment string (one year, same-site, whole app).
 * @param prefs - Preferences to store.
 * @returns A cookie string.
 */
export function prefsCookie(prefs: EditorPrefs): string {
  return `${PREFS_COOKIE}=${encodeURIComponent(serializePrefs(prefs))}; Path=/; Max-Age=31536000; SameSite=Lax`;
}
