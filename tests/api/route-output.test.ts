import { describe, expect, it } from "vitest";
import { codeIdsThrough, routeOutputs } from "@/lib/api/route-output";
import type { Cell } from "@/lib/notebook/types";
import type { RunResult } from "@/lib/runners/types";

const cells: Cell[] = [
  { id: "a", type: "code", source: "" },
  { id: "note", type: "markdown", source: "" },
  { id: "b", type: "code", source: "" },
  { id: "c", type: "code", source: "" },
];
const result = (extra: Partial<RunResult>): RunResult => ({
  stdout: "all", stderr: "", exitCode: 0, generatedSource: "src", executionTimeMs: 3, ...extra,
});

describe("codeIdsThrough", () => {
  it("lists code cells up to and including the last one, skipping Markdown", () => {
    expect(codeIdsThrough(cells, "c")).toEqual(["a", "b", "c"]);
    expect(codeIdsThrough(cells, "b")).toEqual(["a", "b"]);
    expect(codeIdsThrough(cells, "nope")).toEqual([]);
  });
});

describe("routeOutputs", () => {
  it("single Run: only the target cell gets its slice", () => {
    const out = routeOutputs(result({ cellOutputs: ["hello", "", "12"] }), cells, ["c"]);
    expect(Object.keys(out)).toEqual(["c"]);
    expect(out.c.result?.stdout).toBe("12");
    expect(out.c.note).toBeUndefined();
  });

  it("Run all: every cell gets only its own slice, earlier cells read as finished", () => {
    const out = routeOutputs(result({ cellOutputs: ["hello", "", "12"], stderr: "warn" }), cells, ["a", "b", "c"]);
    expect(out.a.result).toMatchObject({ stdout: "hello", stderr: "", exitCode: 0 });
    expect(out.b.result).toMatchObject({ stdout: "", stderr: "", exitCode: 0 });
    expect(out.c.result).toMatchObject({ stdout: "12", stderr: "warn" });
  });

  it("an early stop shows the failure on its cell and a pointer on every later cell", () => {
    const stopped = result({ cellOutputs: ["x", "", ""], stoppedAt: 0, exitCode: 1, stderr: "boom" });
    const out = routeOutputs(stopped, cells, ["a", "b", "c"]);
    expect(out.a.result).toMatchObject({ stdout: "x", exitCode: 1, stderr: "boom" });
    expect(out.a.note).toBeUndefined();
    for (const id of ["b", "c"]) {
      expect(out[id].note).toBe("Not run: execution stopped in cell 1 (exit code 1).");
      expect(out[id].result).toMatchObject({ stdout: "", exitCode: 1, stderr: "boom" });
    }
  });

  it("numbers the stopped cell by its position in the notebook, Markdown included", () => {
    const out = routeOutputs(result({ cellOutputs: ["", "p", ""], stoppedAt: 1, exitCode: 2 }), cells, ["c"]);
    expect(out.c.note).toContain("cell 3");
  });

  it("falls back to the whole result on the last target when there is no per-cell data", () => {
    const failed = result({ exitCode: 1, stdout: "", stderr: "error: x" });
    expect(routeOutputs(failed, cells, ["a", "b"])).toEqual({ b: { result: failed } });
  });
});
