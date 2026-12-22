/** Cookie that remembers the colour theme (read on the server, so the first paint is already correct). */
export const THEME_COOKIE = "cellrun_theme";

/** The two colour themes. */
export type Theme = "dark" | "light";

/** Theme used on a first visit or when the cookie is missing or invalid. */
export const DEFAULT_THEME: Theme = "dark";

/**
 * Validates a raw cookie value.
 * @param value - Raw cookie value or undefined.
 * @returns "light" only for the exact string `light`; everything else is "dark".
 */
export function parseTheme(value: string | undefined): Theme {
  return value === "light" ? "light" : DEFAULT_THEME;
}

/**
 * Returns the other theme.
 * @param theme - Current theme.
 * @returns The theme a toggle switches to.
 */
export function oppositeTheme(theme: Theme): Theme {
  return theme === "dark" ? "light" : "dark";
}

/**
 * Builds the `document.cookie` assignment string (one year, same-site, whole app).
 * @param theme - Theme to store.
 * @returns A cookie string.
 */
export function themeCookie(theme: Theme): string {
  return `${THEME_COOKIE}=${theme}; Path=/; Max-Age=31536000; SameSite=Lax`;
}
