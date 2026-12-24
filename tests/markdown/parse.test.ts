import { describe, expect, it } from "vitest";
import { parseInline, parseMarkdown } from "@/lib/markdown/parse";
import { safeHref } from "@/lib/markdown/safe-url";

describe("safeHref", () => {
  it("allows http, https and mailto", () => {
    expect(safeHref("https://a.com/x")).toBe("https://a.com/x");
    expect(safeHref("mailto:a@b.co")).toBe("mailto:a@b.co");
  });

  it.each(["javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,x", "vbscript:x", "/relative", "//evil.com", ""])(
    "rejects %j",
    (url) => expect(safeHref(url)).toBeNull(),
  );
});

describe("parseInline", () => {
  it("parses code, bold, italic and links", () => {
    expect(parseInline("a `b` **c** *d* [e](https://x.io)").map((n) => n.kind)).toEqual([
      "text", "code", "text", "strong", "text", "em", "text", "link",
    ]);
  });

  it("downgrades unsafe links to plain text", () => {
    const nodes = parseInline("[x](javascript:alert(1))");
    expect(nodes.some((n) => n.kind === "link")).toBe(false);
    expect(nodes[0]).toEqual({ kind: "text", text: "x" });
  });

  it("keeps HTML as literal text", () => {
    expect(parseInline("<img src=x onerror=alert(1)>")).toEqual([{ kind: "text", text: "<img src=x onerror=alert(1)>" }]);
  });
});

describe("parseMarkdown", () => {
  it("parses headings, lists, paragraphs and fences", () => {
    const blocks = parseMarkdown("# Title\n\npara one\nstill one\n\n- a\n- b\n\n```\ncode <b>\n```");
    expect(blocks.map((b) => b.kind)).toEqual(["heading", "paragraph", "list", "code"]);
    expect(blocks[3]).toEqual({ kind: "code", text: "code <b>", lang: "" });
  });

  it("handles empty input and unterminated fences without hanging", () => {
    expect(parseMarkdown("")).toEqual([]);
    expect(parseMarkdown("```\nabc")).toEqual([{ kind: "code", text: "abc", lang: "" }]);
  });
});
