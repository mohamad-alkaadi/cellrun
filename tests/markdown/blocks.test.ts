import { describe, expect, it } from "vitest";
import { parseInline, parseMarkdown, type Block } from "@/lib/markdown/parse";

const kinds = (source: string) => parseMarkdown(source).map((b) => b.kind);
const list = (source: string) => parseMarkdown(source)[0] as Extract<Block, { kind: "list" }>;

describe("whitespace is preserved", () => {
  it("keeps line breaks inside a paragraph as <br> and leaves spaces untouched", () => {
    const [p] = parseMarkdown("one\n    two  spaces\nthree") as Extract<Block, { kind: "paragraph" }>[];
    expect(p.inlines.map((n) => n.kind)).toEqual(["text", "br", "text", "br", "text"]);
    expect(p.inlines[2]).toEqual({ kind: "text", text: "    two  spaces" });
  });

  it("keeps indentation inside fenced code, tabs included", () => {
    const [code] = parseMarkdown("```c\nint main() {\n\treturn 0;\n}\n```") as Extract<Block, { kind: "code" }>[];
    expect(code).toEqual({ kind: "code", lang: "c", text: "int main() {\n\treturn 0;\n}" });
  });
});

describe("lists", () => {
  it("parses ordered lists with their start number", () => {
    const l = list("3. a\n4. b");
    expect([l.ordered, l.start, l.items.length]).toEqual([true, 3, 2]);
  });

  it("nests by indentation, with spaces or tabs", () => {
    for (const indent of ["  ", "    ", "\t"]) {
      const l = list(`- a\n${indent}- b\n${indent}- c\n- d`);
      expect(l.items).toHaveLength(2);
      expect((l.items[0].children[0] as Extract<Block, { kind: "list" }>).items).toHaveLength(2);
    }
  });

  it("parses task items with their state", () => {
    const l = list("- [ ] todo\n- [x] done\n- plain");
    expect(l.items.map((i) => i.checked)).toEqual([false, true, null]);
  });

  it("does not mistake bold text or rules for lists", () => {
    expect(kinds("**bold** text")).toEqual(["paragraph"]);
    expect(kinds("---")).toEqual(["hr"]);
    expect(kinds("* * *")).toEqual(["hr"]);
  });
});

describe("other blocks", () => {
  it("parses quotes recursively", () => {
    const [q] = parseMarkdown("> # Title\n> - a\n> - b") as Extract<Block, { kind: "quote" }>[];
    expect(q.blocks.map((b) => b.kind)).toEqual(["heading", "list"]);
  });

  it("parses tables with alignment", () => {
    const [t] = parseMarkdown("| a | b |\n|:--|--:|\n| 1 | 2 |\n| 3 | 4 |") as Extract<Block, { kind: "table" }>[];
    expect([t.head.length, t.rows.length, t.align]).toEqual([2, 2, ["left", "right"]]);
  });

  it("ends a paragraph at the next block start", () => {
    expect(kinds("text\n# head\nmore\n- item\n> q")).toEqual(["paragraph", "heading", "paragraph", "list", "quote"]);
  });
});

describe("inline nesting", () => {
  it("nests emphasis, supports strikethrough and underscores", () => {
    const [strong] = parseInline("**bold _and italic_**");
    expect(strong.kind).toBe("strong");
    expect((strong as { children: { kind: string }[] }).children.map((n) => n.kind)).toEqual(["text", "em"]);
    expect(parseInline("~~gone~~")[0].kind).toBe("del");
  });

  it("leaves snake_case, multiplication and escaped marks alone", () => {
    expect(parseInline("snake_case_name")).toEqual([{ kind: "text", text: "snake_case_name" }]);
    expect(parseInline("2 * 3 * 4").every((n) => n.kind === "text")).toBe(true);
    expect(parseInline("\\*not em\\*").map((n) => n.kind)).toEqual(["text", "text", "text"]);
  });

  it("autolinks safe URLs and nothing else", () => {
    expect(parseInline("see https://a.io/x.")[1]).toMatchObject({ kind: "link", href: "https://a.io/x" });
    expect(parseInline("[x](javascript:1)").some((n) => n.kind === "link")).toBe(false);
  });
});
