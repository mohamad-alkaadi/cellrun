import { describe, expect, it } from "vitest";
import { applyFormat, toggleWrap } from "@/lib/markdown/format";
import { continueMarkdown, markdownKeyEdit, matchFormatKey } from "@/lib/markdown/keys";

const run = (action: Parameters<typeof applyFormat>[0], text: string, s: number, e = s) => applyFormat(action, text, s, e);

describe("format actions", () => {
  it("wraps the selection and toggles it back off", () => {
    const on = toggleWrap("a word b", 2, 6, "**", "bold");
    expect(on).toEqual({ text: "a **word** b", start: 4, end: 8 });
    expect(toggleWrap(on.text, on.start, on.end, "**", "bold").text).toBe("a word b");
  });

  it("inserts a selected placeholder when nothing is selected", () => {
    expect(run("bold", "x", 1)).toEqual({ text: "x**bold**", start: 3, end: 7 });
  });

  it("cycles headings through #, ## and ### and back to none", () => {
    let t = "title";
    const seen = [1, 2, 3, 4].map(() => (t = run("heading", t, 0).text));
    expect(seen).toEqual(["# title", "## title", "### title", "title"]);
  });

  it("prefixes every selected line and removes the prefix when all have it", () => {
    const on = run("bullets", "a\nb", 0, 3);
    expect(on.text).toBe("- a\n- b");
    expect(run("bullets", on.text, 0, on.text.length).text).toBe("a\nb");
    expect(run("tasks", "a", 0).text).toBe("- [ ] a");
    expect(run("quote", "a\nb", 0, 3).text).toBe("> a\n> b");
  });

  it("numbers lines 1. 2. 3. and strips them again", () => {
    const on = run("numbered", "a\nb\nc", 0, 5);
    expect(on.text).toBe("1. a\n2. b\n3. c");
    expect(run("numbered", on.text, 0, on.text.length).text).toBe("a\nb\nc");
  });

  it("inserts blocks on their own lines", () => {
    expect(run("rule", "text", 4).text).toBe("text\n---");
    expect(run("table", "", 0).text.split("\n")).toHaveLength(3);
    expect(run("codeblock", "x = 1", 0, 5).text).toBe("```\nx = 1\n```");
  });

  it("builds a link with the URL selected", () => {
    const r = run("link", "see docs", 4, 8);
    expect(r.text).toBe("see [docs](https://)");
    expect(r.text.slice(r.start, r.end)).toBe("https://");
  });
});

describe("Enter continues markdown", () => {
  const enter = (text: string) => continueMarkdown(text, text.length, text.length);

  it("continues bullets, numbers (incremented), tasks (unchecked) and quotes", () => {
    expect(enter("- a")?.text).toBe("- a\n- ");
    expect(enter("9. a")?.text).toBe("9. a\n10. ");
    expect(enter("- [x] done")?.text).toBe("- [x] done\n- [ ] ");
    expect(enter("> q")?.text).toBe("> q\n> ");
  });

  it("keeps indentation, tabs included", () => {
    expect(enter("\t\tdeep")?.text).toBe("\t\tdeep\n\t\t");
    expect(enter("  - sub")?.text).toBe("  - sub\n  - ");
  });

  it("ends the list when the item is empty, and ignores plain lines", () => {
    expect(enter("- a\n- ")?.text).toBe("- a\n");
    expect(enter("plain")).toBeNull();
    expect(continueMarkdown("- a", 1, 1)).toBeNull();
  });
});

describe("shortcuts", () => {
  const key = (k: string, mods: object = {}) => ({ key: k, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...mods });

  it("maps Ctrl+B / I / K / E and ignores other combinations", () => {
    expect(matchFormatKey(key("b", { ctrlKey: true }))).toBe("bold");
    expect(matchFormatKey(key("K", { metaKey: true }))).toBe("link");
    expect(matchFormatKey(key("b", { ctrlKey: true, shiftKey: true }))).toBeNull();
    expect(matchFormatKey(key("b"))).toBeNull();
  });

  it("only treats a plain Enter as list continuation", () => {
    expect(markdownKeyEdit(key("Enter"), "- a", 3, 3)?.text).toBe("- a\n- ");
    expect(markdownKeyEdit(key("Enter", { shiftKey: true }), "- a", 3, 3)).toBeNull();
  });
});

describe("Tab on list lines", () => {
  it("nests and un-nests the whole line, keeping the caret after the marker", () => {
    const r = markdownKeyEdit({ key: "Tab", ctrlKey: false, metaKey: false, altKey: false, shiftKey: false }, "- a\n- ", 6, 6);
    expect(r).toEqual({ text: "- a\n  - ", start: 8, end: 8 });
    const back = markdownKeyEdit({ key: "Tab", ctrlKey: false, metaKey: false, altKey: false, shiftKey: true }, "- a\n  - ", 8, 8);
    expect(back?.text).toBe("- a\n- ");
  });

  it("leaves plain lines to the default Tab", () => {
    expect(markdownKeyEdit({ key: "Tab", ctrlKey: false, metaKey: false, altKey: false, shiftKey: false }, "text", 4, 4)).toBeNull();
  });
});
