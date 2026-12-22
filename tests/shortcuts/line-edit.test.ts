import { describe, expect, it } from "vitest";
import { matchLineEdit } from "@/lib/shortcuts/bindings";
import { duplicateLinesDown, moveLines } from "@/lib/shortcuts/line-edit";
import { tokenizeKeys } from "@/lib/shortcuts/keycaps";
import { key } from "./helpers";

describe("duplicateLinesDown", () => {
  it("duplicates the caret line and puts the caret on the copy", () => {
    expect(duplicateLinesDown("a\nbc\nd", 3, 3)).toEqual({ text: "a\nbc\nbc\nd", start: 6, end: 6 });
  });

  it("duplicates every selected line and selects the copy", () => {
    const edit = duplicateLinesDown("a\nb\nc", 0, 3);
    expect(edit).toEqual({ text: "a\nb\na\nb\nc", start: 4, end: 7 });
  });

  it("works on the last line without a trailing newline", () => {
    expect(duplicateLinesDown("a\nb", 3, 3)).toEqual({ text: "a\nb\nb", start: 5, end: 5 });
  });

  it("duplicates an empty last line after a trailing newline", () => {
    expect(duplicateLinesDown("a\n", 2, 2)).toEqual({ text: "a\n\n", start: 3, end: 3 });
  });

  it("ignores a selection that ends at the start of the next line", () => {
    expect(duplicateLinesDown("a\nb\n", 0, 2).text).toBe("a\na\nb\n");
  });
});

describe("moveLines", () => {
  it("moves a line down and keeps the cursor offset inside it", () => {
    expect(moveLines("ab\ncd\nef", 1, 1, 1)).toEqual({ text: "cd\nab\nef", start: 4, end: 4 });
  });

  it("moves a line up and keeps the cursor offset inside it", () => {
    expect(moveLines("ab\ncd\nef", 4, 4, -1)).toEqual({ text: "cd\nab\nef", start: 1, end: 1 });
  });

  it("moves a multi-line selection as one block", () => {
    const edit = moveLines("a\nb\nc\nd", 0, 3, 1);
    expect(edit).toEqual({ text: "c\na\nb\nd", start: 2, end: 5 });
    expect(moveLines(edit!.text, edit!.start, edit!.end, -1)?.text).toBe("a\nb\nc\nd");
  });

  it("is a no-op at the last line and at the first line", () => {
    expect(moveLines("a\nb", 3, 3, 1)).toBeNull();
    expect(moveLines("a\nb", 0, 0, -1)).toBeNull();
    expect(moveLines("a\nb\nc", 2, 5, 1)).toBeNull();
    expect(moveLines("a\nb\nc", 0, 3, -1)).toBeNull();
  });

  it("moves a line up from the second line (previous line starts at 0)", () => {
    expect(moveLines("a\nb", 2, 2, -1)).toEqual({ text: "b\na", start: 0, end: 0 });
  });

  it("swaps with an empty line before a trailing newline", () => {
    expect(moveLines("a\n", 0, 0, 1)).toEqual({ text: "\na", start: 1, end: 1 });
    expect(moveLines("a\n\nb", 2, 2, -1)).toEqual({ text: "\na\nb", start: 0, end: 0 });
  });

  it("moves across an empty first line", () => {
    expect(moveLines("\nb", 1, 1, -1)).toEqual({ text: "b\n", start: 0, end: 0 });
  });
});

describe("matchLineEdit", () => {
  it("matches the three shortcuts", () => {
    expect(matchLineEdit(key("ArrowDown", { altKey: true, shiftKey: true }))).toBe("duplicateDown");
    expect(matchLineEdit(key("ArrowDown", { ctrlKey: true, shiftKey: true }))).toBe("moveDown");
    expect(matchLineEdit(key("ArrowUp", { ctrlKey: true, shiftKey: true }))).toBe("moveUp");
  });

  it("ignores other combinations", () => {
    expect(matchLineEdit(key("ArrowDown"))).toBeNull();
    expect(matchLineEdit(key("ArrowDown", { shiftKey: true }))).toBeNull();
    expect(matchLineEdit(key("ArrowDown", { ctrlKey: true }))).toBeNull();
    expect(matchLineEdit(key("ArrowUp", { altKey: true, shiftKey: true }))).toBeNull();
    expect(matchLineEdit(key("ArrowDown", { ctrlKey: true, shiftKey: true, altKey: true }))).toBeNull();
    expect(matchLineEdit(key("ArrowDown", { ctrlKey: true, shiftKey: true, metaKey: true }))).toBeNull();
  });
});

describe("tokenizeKeys", () => {
  it("round-trips the label and marks keycaps", () => {
    for (const label of ["Ctrl+M A / B", "Alt+Shift+↓", "↑ / ↓ or K / J", "Esc"]) {
      expect(tokenizeKeys(label).map((t) => t.text).join("")).toBe(label);
    }
    expect(tokenizeKeys("Ctrl+S").filter((t) => t.kind === "key").map((t) => t.text)).toEqual(["Ctrl", "S"]);
  });
});
