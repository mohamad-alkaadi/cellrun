import { describe, expect, it } from "vitest";
import { codeSourcesUpTo, createCell, insertCell, moveCell, removeCell, updateCellSource } from "@/lib/notebook/cells";
import type { Cell } from "@/lib/notebook/types";

const mk = (id: string, type: "code" | "markdown" = "code", source = id): Cell => ({ id, type, source });

describe("cell helpers", () => {
  it("creates cells with unique ids", () => {
    expect(createCell("code").id).not.toBe(createCell("code").id);
  });

  it("inserts after an index or appends", () => {
    const cells = [mk("a"), mk("b")];
    expect(insertCell(cells, mk("n"), 0).map((c) => c.id)).toEqual(["a", "n", "b"]);
    expect(insertCell(cells, mk("n")).map((c) => c.id)).toEqual(["a", "b", "n"]);
    expect(insertCell([], mk("n")).map((c) => c.id)).toEqual(["n"]);
  });

  it("updates and removes without mutating", () => {
    const cells = [mk("a"), mk("b")];
    expect(updateCellSource(cells, "a", "z")[0].source).toBe("z");
    expect(cells[0].source).toBe("a");
    expect(removeCell(cells, "a").map((c) => c.id)).toEqual(["b"]);
  });

  it("reorders and ignores out-of-range moves", () => {
    const cells = [mk("a"), mk("b"), mk("c")];
    expect(moveCell(cells, "b", -1).map((c) => c.id)).toEqual(["b", "a", "c"]);
    expect(moveCell(cells, "b", 1).map((c) => c.id)).toEqual(["a", "c", "b"]);
    expect(moveCell(cells, "a", -1)).toBe(cells);
    expect(moveCell(cells, "c", 1)).toBe(cells);
    expect(moveCell(cells, "nope", 1)).toBe(cells);
  });

  it("collects only code sources up to the target cell", () => {
    const cells = [mk("a"), mk("m", "markdown", "# hi"), mk("b"), mk("c")];
    expect(codeSourcesUpTo(cells, "b")).toEqual(["a", "b"]);
    expect(codeSourcesUpTo(cells, "zzz")).toEqual([]);
  });
});
