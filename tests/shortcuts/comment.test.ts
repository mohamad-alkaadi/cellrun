import { describe, expect, it } from "vitest";
import { toggleLineComment } from "@/lib/shortcuts/comment";

describe("toggleLineComment", () => {
  it("comments the caret line and moves the caret with the text", () => {
    expect(toggleLineComment("a\nbc", 3, 3)).toEqual({ text: "a\n// bc", start: 6, end: 6 });
  });

  it("uncomments a commented line (with or without a space)", () => {
    expect(toggleLineComment("// a", 4, 4).text).toBe("a");
    expect(toggleLineComment("//a", 0, 0).text).toBe("a");
  });

  it("comments all selected lines at the shallowest indent and skips blank lines", () => {
    const text = "  a\n\n    b";
    const edit = toggleLineComment(text, 0, text.length);
    expect(edit.text).toBe("  // a\n\n  //   b");
    expect(edit.end).toBe(edit.text.length);
  });

  it("uncomments when every non-blank line is already commented", () => {
    expect(toggleLineComment("// a\n\n  // b", 0, 11).text).toBe("a\n\n  b");
  });

  it("comments everything when only some lines are commented", () => {
    expect(toggleLineComment("// a\nb", 0, 6).text).toBe("// // a\n// b");
  });

  it("comments an empty line and round-trips", () => {
    expect(toggleLineComment("", 0, 0).text).toBe("// ");
    const once = toggleLineComment("x\ny", 0, 3);
    expect(toggleLineComment(once.text, once.start, once.end).text).toBe("x\ny");
  });
});
