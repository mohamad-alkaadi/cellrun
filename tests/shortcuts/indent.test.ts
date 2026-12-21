import { describe, expect, it } from "vitest";
import { indentSelection, outdentSelection } from "@/lib/shortcuts/indent";

describe("indentSelection", () => {
  it("inserts two spaces at a bare caret", () => {
    expect(indentSelection("ab", 1, 1)).toEqual({ text: "a  b", start: 3, end: 3 });
  });

  it("indents every selected line and keeps the selection on the same content", () => {
    const text = "a\nb\nc";
    const edit = indentSelection(text, 0, text.length);
    expect(edit.text).toBe("  a\n  b\n  c");
    expect(edit.text.slice(edit.start, edit.end)).toBe("a\n  b\n  c");
  });

  it("skips a line the selection only touches by its trailing break and blank lines", () => {
    expect(indentSelection("a\n\nb\n", 0, 5).text).toBe("  a\n\n  b\n");
    expect(indentSelection("a\nb", 0, 2).text).toBe("  a\nb");
  });
});

describe("outdentSelection", () => {
  it("removes up to two spaces or a tab from each touched line", () => {
    expect(outdentSelection("    a\n b\n\tc\nd", 0, 13).text).toBe("  a\nb\nc\nd");
  });

  it("outdents the caret line only and clamps the caret", () => {
    const edit = outdentSelection("x\n  y", 4, 4);
    expect(edit).toEqual({ text: "x\ny", start: 2, end: 2 });
  });

  it("round-trips with indent", () => {
    const text = "a\nb\nc";
    const indented = indentSelection(text, 0, text.length);
    expect(outdentSelection(indented.text, indented.start, indented.end).text).toBe(text);
  });

  it("is a no-op without indentation", () => {
    expect(outdentSelection("abc", 1, 2)).toEqual({ text: "abc", start: 1, end: 2 });
  });
});
