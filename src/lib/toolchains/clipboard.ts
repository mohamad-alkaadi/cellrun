/**
 * Copies text to the clipboard.
 * @param text - Text to copy.
 * @returns True on success, false when the clipboard is unavailable or denied.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (!navigator.clipboard?.writeText) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
