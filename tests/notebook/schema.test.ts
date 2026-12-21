import { describe, expect, it } from "vitest";
import { MAX_CELLS, MAX_CELL_CHARS } from "@/lib/api/limits";
import { MAX_NOTEBOOK_BYTES, parseNotebookText, serializeNotebook } from "@/lib/notebook/io";
import { validateNotebook } from "@/lib/notebook/schema";

const good = { version: 1, language: "c", cells: [{ id: "a1", type: "code", source: "x" }] };
const bad = (patch: object) => validateNotebook({ ...good, ...patch }).ok;

describe("validateNotebook", () => {
  it("accepts a valid notebook", () => {
    expect(validateNotebook(good)).toEqual({ ok: true, value: good });
  });

  it.each([null, [], "s", 3])("rejects non-object %j", (v) => {
    expect(validateNotebook(v).ok).toBe(false);
  });

  it.each(["cpp", "go", "rust", "csharp", "java"])("accepts a %s notebook but still rejects unsupported languages", (language) => {
    expect(bad({ language })).toBe(true);
    expect(bad({ language: "kotlin" })).toBe(false);
  });

  it("rejects wrong version, language and extra top-level fields", () => {
    expect(bad({ version: 2 })).toBe(false);
    expect(bad({ language: "python" })).toBe(false);
    expect(bad({ extra: 1 })).toBe(false);
    expect(validateNotebook({ version: 1, language: "c" }).ok).toBe(false);
  });

  it("rejects malformed cells", () => {
    const cell = (c: object) => bad({ cells: [{ ...good.cells[0], ...c }] });
    expect(cell({ type: "html" })).toBe(false);
    expect(cell({ source: 5 })).toBe(false);
    expect(cell({ id: "../etc" })).toBe(false);
    expect(cell({ extra: true })).toBe(false);
    expect(cell({ source: "x".repeat(MAX_CELL_CHARS + 1) })).toBe(false);
    expect(bad({ cells: [null] })).toBe(false);
    expect(bad({ cells: "x" })).toBe(false);
  });

  it("rejects duplicate ids and too many cells", () => {
    expect(bad({ cells: [good.cells[0], good.cells[0]] })).toBe(false);
    const many = Array.from({ length: MAX_CELLS + 1 }, (_, i) => ({ id: `c${i}`, type: "code", source: "" }));
    expect(bad({ cells: many })).toBe(false);
  });

  it("does not allow prototype pollution keys through", () => {
    const text = '{"version":1,"language":"c","cells":[],"__proto__":{"x":1}}';
    expect(parseNotebookText(text).ok).toBe(false);
  });
});

describe("notebook io", () => {
  it("round-trips through serialize and parse", () => {
    const text = serializeNotebook(good as never);
    expect(parseNotebookText(text)).toEqual({ ok: true, value: good });
  });

  it("rejects invalid JSON and oversize files with friendly errors", () => {
    expect(parseNotebookText("{")).toEqual({ ok: false, error: "File is not valid JSON." });
    expect(parseNotebookText(" ".repeat(MAX_NOTEBOOK_BYTES + 1)).ok).toBe(false);
  });
});
