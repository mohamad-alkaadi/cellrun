const ALLOWED_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);

/**
 * Validates a link target against a protocol allowlist.
 * @param url - Untrusted URL from Markdown.
 * @returns The normalized URL, or null when unsafe.
 */
export function safeHref(url: string): string | null {
  try {
    const parsed = new URL(url);
    return ALLOWED_PROTOCOLS.has(parsed.protocol) ? parsed.href : null;
  } catch {
    return null;
  }
}
