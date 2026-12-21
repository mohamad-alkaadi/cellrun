import { describe, expect, it } from "vitest";
import type { Cell } from "@/lib/notebook/types";
import { restoreDeleted } from "@/lib/shortcuts/undo";
import { codeIdsInScope } from "@/lib/shortcuts/run-range";
import { neighborId } from "@/lib/shortcuts/navigation";
import { MAX_UNDO, popDeleted, pushDeleted, type DeletedCell } from "@/lib/shortcuts/undo";

const cell = (id: string, type: Cell["type"] = "code"): Cell => ({ id, type, source: id });
const cells = [cell("a"), cell("b", "markdown"), cell("c"), cell("d")];

describe("undo stack", () => {
  it("pops entries last-in first-out and reports empty", () => {
    let stack: DeletedCell[] = [];
    stack = pushDeleted(stack, { cell: cell("x"), index: 0 });
    stack = pushDeleted(stack, { cell: cell("y"), index: 1 });
    const first = popDeleted(stack);
    expect(first.entry?.cell.id).toBe("y");
    expect(popDeleted(first.stack).entry?.cell.id).toBe("x");
    expect(popDeleted([]).entry).toBeNull();
  });

  it("keeps only the newest MAX_UNDO entries", () => {
    let stack: DeletedCell[] = [];
    for (let i = 0; i < MAX_UNDO + 5; i++) stack = pushDeleted(stack, { cell: cell(String(i)), index: 0 });
    expect(stack).toHaveLength(MAX_UNDO);
    expect(stack[0].cell.id).toBe("5");
  });

  it("restores at the previous index, clamped to the list", () => {
    const rest = cells.filter((c) => c.id !== "c");
    expect(restoreDeleted(rest, { cell: cells[2], index: 2 }).map((c) => c.id)).toEqual(["a", "b", "c", "d"]);
    expect(restoreDeleted(rest, { cell: cells[2], index: 0 })[0].id).toBe("c");
    expect(restoreDeleted(rest, { cell: cells[2], index: 99 }).at(-1)?.id).toBe("c");
  });
});

describe("run scopes and navigation", () => {
  it("selects code ids for all / before / after", () => {
    expect(codeIdsInScope(cells, null, "all")).toEqual(["a", "c", "d"]);
    expect(codeIdsInScope(cells, "c", "before")).toEqual(["a"]);
    expect(codeIdsInScope(cells, "c", "after")).toEqual(["c", "d"]);
    expect(codeIdsInScope(cells, "b", "after")).toEqual(["c", "d"]);
    expect(codeIdsInScope(cells, "nope", "before")).toEqual([]);
  });

  it("finds neighbours and falls back to the ends", () => {
    expect(neighborId(cells, "a", 1)).toBe("b");
    expect(neighborId(cells, "a", -1)).toBeNull();
    expect(neighborId(cells, "d", 1)).toBeNull();
    expect(neighborId(cells, null, 1)).toBe("a");
    expect(neighborId(cells, null, -1)).toBe("d");
    expect(neighborId([], "a", 1)).toBeNull();
  });
});
