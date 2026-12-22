import { describe, expect, it } from "vitest";
import { CHORD_KEYS, CHORD_TIMEOUT_MS, isChordActive, isChordStart, stepChord } from "@/lib/shortcuts/chord";
import { key } from "./helpers";

describe("Ctrl+M chord", () => {
  it("starts only on Ctrl+M (never Cmd+M or extra modifiers)", () => {
    expect(isChordStart(key("m", { ctrlKey: true }))).toBe(true);
    expect(isChordStart(key("M", { ctrlKey: true }))).toBe(true);
    expect(isChordStart(key("m", { metaKey: true }))).toBe(false);
    expect(isChordStart(key("m", { ctrlKey: true, shiftKey: true }))).toBe(false);
    expect(isChordStart(key("m"))).toBe(false);
  });

  it("is active up to 1500 ms and expires afterwards", () => {
    expect(isChordActive(null, 5000)).toBe(false);
    expect(isChordActive(1000, 1000 + CHORD_TIMEOUT_MS)).toBe(true);
    expect(isChordActive(1000, 1000 + CHORD_TIMEOUT_MS + 1)).toBe(false);
  });

  it("resolves every second key and clears the pending state", () => {
    for (const [k, command] of Object.entries(CHORD_KEYS)) {
      const step = stepChord(1000, key(k), 1200);
      expect(step).toEqual({ since: null, command, handled: true });
    }
    expect(Object.keys(CHORD_KEYS).sort().join("")).toBe("abdhjklmoyz");
  });

  it("accepts the second key while Ctrl is still held and uppercase letters", () => {
    expect(stepChord(0, key("B", { ctrlKey: true }), 10).command).toBe("insertBelow");
  });

  it("ignores the second key after expiry or for unknown keys", () => {
    expect(stepChord(0, key("b"), CHORD_TIMEOUT_MS + 1)).toEqual({ since: null, command: null, handled: false });
    expect(stepChord(0, key("x"), 10)).toEqual({ since: null, command: null, handled: false });
    expect(stepChord(null, key("b"), 10).handled).toBe(false);
  });

  it("keeps waiting through bare modifier presses and starts on Ctrl+M", () => {
    expect(stepChord(100, key("Shift", { shiftKey: true }), 200)).toEqual({ since: 100, command: null, handled: false });
    expect(stepChord(null, key("m", { ctrlKey: true }), 777)).toEqual({ since: 777, command: null, handled: true });
  });
});
