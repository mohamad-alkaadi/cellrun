import { isModifierKey, type KeyLike } from "./keys";

/** How long (ms) the second key of a Ctrl+M chord may be delayed. */
export const CHORD_TIMEOUT_MS = 1500;

/** Commands reachable through the Ctrl+M prefix. */
export type ChordCommand =
  | "insertAbove"
  | "insertBelow"
  | "delete"
  | "undelete"
  | "toMarkdown"
  | "toCode"
  | "moveUp"
  | "moveDown"
  | "toggleOutput"
  | "toggleLineNumbers"
  | "toggleHelp";

/** Second-key to command table for the Ctrl+M chord. */
export const CHORD_KEYS: Record<string, ChordCommand> = {
  a: "insertAbove",
  b: "insertBelow",
  d: "delete",
  z: "undelete",
  m: "toMarkdown",
  y: "toCode",
  k: "moveUp",
  j: "moveDown",
  o: "toggleOutput",
  l: "toggleLineNumbers",
  h: "toggleHelp",
};

/** Result of feeding one key into the chord state machine. */
export interface ChordStep {
  since: number | null;
  command: ChordCommand | null;
  handled: boolean;
}

/**
 * Tells whether a key press is the Ctrl+M chord prefix (never Cmd+M).
 * @param k - Key event.
 * @returns True for Ctrl+M without other modifiers.
 */
export function isChordStart(k: KeyLike): boolean {
  return k.ctrlKey && !k.metaKey && !k.altKey && !k.shiftKey && k.key.toLowerCase() === "m";
}

/**
 * Tells whether a pending chord is still within its time window.
 * @param since - Timestamp when the prefix was pressed, or null.
 * @param now - Current timestamp in ms.
 * @returns True when the second key may still arrive.
 */
export function isChordActive(since: number | null, now: number): boolean {
  return since !== null && now - since <= CHORD_TIMEOUT_MS;
}

/**
 * Advances the chord state machine by one key press.
 * @param since - Pending chord timestamp, or null.
 * @param k - Key event.
 * @param now - Current timestamp in ms.
 * @returns New pending timestamp, the resolved command (if any) and whether the key was consumed.
 */
export function stepChord(since: number | null, k: KeyLike, now: number): ChordStep {
  if (isChordStart(k)) return { since: now, command: null, handled: true };
  if (!isChordActive(since, now)) return { since: null, command: null, handled: false };
  if (isModifierKey(k.key)) return { since, command: null, handled: false };
  const command = k.metaKey || k.altKey ? null : CHORD_KEYS[k.key.toLowerCase()] ?? null;
  return { since: null, command, handled: command !== null };
}
