import { describe, expect, it } from "vitest";
import { isRunCellAction, matchEditorKey, matchShortcut } from "@/lib/shortcuts/bindings";
import { SHORTCUT_GROUPS } from "@/lib/shortcuts/catalog";
import { key } from "./helpers";

describe("matchShortcut", () => {
  it("matches every execution binding", () => {
    expect(matchShortcut(key("Enter", { shiftKey: true }), "edit")).toBe("runAdvance");
    expect(matchShortcut(key("Enter", { ctrlKey: true }), "edit")).toBe("runStay");
    expect(matchShortcut(key("Enter", { altKey: true }), "edit")).toBe("runInsert");
    expect(matchShortcut(key("F9", { ctrlKey: true }), "edit")).toBe("runAll");
    expect(matchShortcut(key("F8", { ctrlKey: true }), "edit")).toBe("runBefore");
    expect(matchShortcut(key("F10", { ctrlKey: true }), "edit")).toBe("runAfter");
  });

  it("matches Ctrl+S in either case", () => {
    expect(matchShortcut(key("s", { ctrlKey: true }), "edit")).toBe("save");
    expect(matchShortcut(key("S", { ctrlKey: true }), "edit")).toBe("save");
  });

  it("only enables plain navigation keys in command mode", () => {
    expect(matchShortcut(key("Enter"), "command")).toBe("focusEditor");
    expect(matchShortcut(key("ArrowUp"), "command")).toBe("prevCell");
    expect(matchShortcut(key("k"), "command")).toBe("prevCell");
    expect(matchShortcut(key("ArrowDown"), "command")).toBe("nextCell");
    expect(matchShortcut(key("j"), "command")).toBe("nextCell");
    for (const k of ["Enter", "ArrowUp", "k", "j"]) expect(matchShortcut(key(k), "edit")).toBeNull();
  });

  it("ignores unrelated modifier combinations", () => {
    expect(matchShortcut(key("Enter", { metaKey: true }), "edit")).toBeNull();
    expect(matchShortcut(key("s", { metaKey: true }), "edit")).toBeNull();
    expect(matchShortcut(key("Enter", { ctrlKey: true, shiftKey: true }), "edit")).toBeNull();
    expect(matchShortcut(key("Enter", { ctrlKey: true, altKey: true }), "edit")).toBeNull();
    expect(matchShortcut(key("k", { ctrlKey: true }), "command")).toBeNull();
    expect(matchShortcut(key("j", { shiftKey: true }), "command")).toBeNull();
    expect(matchShortcut(key("F9"), "edit")).toBeNull();
  });

  it("flags only the three run-cell actions", () => {
    expect(isRunCellAction("runAdvance") && isRunCellAction("runStay") && isRunCellAction("runInsert")).toBe(true);
    expect(isRunCellAction("runAll")).toBe(false);
    expect(isRunCellAction(null)).toBe(false);
  });
});

describe("matchEditorKey", () => {
  it("matches Tab, Shift+Tab, Ctrl+/ and Esc", () => {
    expect(matchEditorKey(key("Tab"))).toBe("indent");
    expect(matchEditorKey(key("Tab", { shiftKey: true }))).toBe("outdent");
    expect(matchEditorKey(key("/", { ctrlKey: true }))).toBe("comment");
    expect(matchEditorKey(key("Escape"))).toBe("escape");
  });

  it("ignores other combinations", () => {
    expect(matchEditorKey(key("Tab", { ctrlKey: true }))).toBeNull();
    expect(matchEditorKey(key("/", { metaKey: true }))).toBeNull();
    expect(matchEditorKey(key("Escape", { shiftKey: true }))).toBeNull();
    expect(matchEditorKey(key("a"))).toBeNull();
  });
});

describe("catalog", () => {
  it("documents every shortcut group", () => {
    expect(SHORTCUT_GROUPS.map((g) => g.title)).toHaveLength(4);
    expect(SHORTCUT_GROUPS.flatMap((g) => g.items.map((i) => i.keys))).toContain("Ctrl+F10");
  });
});
