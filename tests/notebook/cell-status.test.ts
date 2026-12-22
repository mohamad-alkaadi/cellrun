import { describe, expect, it } from "vitest";
import { cellStatus } from "@/lib/notebook/cell-status";
import type { CellOutput } from "@/lib/notebook/types";

const ran = (exitCode: number): CellOutput => ({ result: { stdout: "", stderr: "", exitCode, generatedSource: "", executionTimeMs: 1 } });

describe("cellStatus", () => {
  it("is idle before a run", () => expect(cellStatus(undefined, false)).toBe("idle"));
  it("is running while executing, even with old output", () => expect(cellStatus(ran(0), true)).toBe("running"));
  it("passes on exit code 0", () => expect(cellStatus(ran(0), false)).toBe("pass"));
  it("fails on a non-zero exit or a request error", () => {
    expect(cellStatus(ran(1), false)).toBe("fail");
    expect(cellStatus({ error: "boom" }, false)).toBe("fail");
  });
});
