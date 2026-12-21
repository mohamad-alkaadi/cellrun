import { describe, expect, it } from "vitest";
import { parseExecuteRequest } from "@/lib/api/validate-request";
import { MAX_CELLS, MAX_CELL_CHARS, MAX_TOTAL_CHARS } from "@/lib/api/limits";

const ok = { language: "c", cellsUpToN: ["int x;"] };

describe("parseExecuteRequest", () => {
  it("accepts a valid payload", () => {
    expect(parseExecuteRequest(ok)).toEqual({ ok: true, value: ok });
  });

  it.each([null, "x", 5, [], undefined])("rejects non-object body %j", (body) => {
    expect(parseExecuteRequest(body).ok).toBe(false);
  });

  it.each(["c", "cpp", "go", "java", "javascript", "typescript"])("accepts language %s", (language) => {
    expect(parseExecuteRequest({ ...ok, language }).ok).toBe(true);
  });

  it.each(["python", "kotlin", "C", "C#", "Rust", "c++", "Go", "", "bash", 1, null])("rejects language %j", (language) => {
    expect(parseExecuteRequest({ ...ok, language }).ok).toBe(false);
  });

  it("rejects unknown fields (including command-like ones)", () => {
    expect(parseExecuteRequest({ ...ok, args: ["--evil"] }).ok).toBe(false);
  });

  it.each([[[]], ["abc"], [[1]], [[null]]])("rejects cells %j", (cellsUpToN) => {
    expect(parseExecuteRequest({ ...ok, cellsUpToN }).ok).toBe(false);
  });

  it("enforces cell count, cell size and total size limits", () => {
    expect(parseExecuteRequest({ ...ok, cellsUpToN: Array(MAX_CELLS + 1).fill("x") }).ok).toBe(false);
    expect(parseExecuteRequest({ ...ok, cellsUpToN: ["x".repeat(MAX_CELL_CHARS + 1)] }).ok).toBe(false);
    const big = Array(Math.ceil(MAX_TOTAL_CHARS / MAX_CELL_CHARS) + 1).fill("x".repeat(MAX_CELL_CHARS));
    expect(parseExecuteRequest({ ...ok, cellsUpToN: big }).ok).toBe(false);
  });
});
