import type { KeyLike } from "@/lib/shortcuts/keys";

/** Builds a key event shape with all modifiers off unless overridden. */
export const key = (k: string, mods: Partial<KeyLike> = {}): KeyLike => ({
  key: k, ctrlKey: false, shiftKey: false, altKey: false, metaKey: false, ...mods,
});
