/** Minimal keyboard-event shape used by all shortcut matchers (React and DOM events both fit). */
export interface KeyLike {
  key: string;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  metaKey: boolean;
}

const MODIFIER_KEYS = new Set(["Control", "Shift", "Alt", "AltGraph", "Meta", "CapsLock"]);

/**
 * Tells whether a key is a bare modifier press (no character or command).
 * @param key - The `KeyboardEvent.key` value.
 * @returns True for Control, Shift, Alt, Meta and similar keys.
 */
export function isModifierKey(key: string): boolean {
  return MODIFIER_KEYS.has(key);
}

/**
 * Tells whether no Ctrl, Alt, Shift or Meta modifier is held.
 * @param k - Key event.
 * @returns True when the key is pressed on its own.
 */
export function isPlainKey(k: KeyLike): boolean {
  return !k.ctrlKey && !k.altKey && !k.shiftKey && !k.metaKey;
}
