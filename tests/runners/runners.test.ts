import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getRunner } from "@/lib/runners";

const original = process.env.TMPDIR;
let privateTmp = "";
beforeAll(() => {
  privateTmp = mkdtempSync(join(tmpdir(), "cellrun-test-"));
  process.env.TMPDIR = privateTmp;
});
afterAll(() => {
  process.env.TMPDIR = original;
  rmSync(privateTmp, { recursive: true, force: true });
});

const c = (cells: string[]) => getRunner("c").run({ language: "c", cellsUpToN: cells });
const js = (cells: string[]) => getRunner("javascript").run({ language: "javascript", cellsUpToN: cells });
const ts = (cells: string[]) => getRunner("typescript").run({ language: "typescript", cellsUpToN: cells });

describe("C runner", () => {
  it("rebuilds cells 1..N and runs the merged program", async () => {
    const r = await c(["#include <stdio.h>\nint add(int a,int b){return a+b;}", 'printf("%d\\n", add(2,3));']);
    expect(r).toMatchObject({ stdout: "5\n", exitCode: 0 });
    expect(r.executionTimeMs).toBeGreaterThanOrEqual(0);
    expect(r.generatedSource).toContain("int main(void)");
  });

  it("returns compiler errors with a nonzero exit code and the source", async () => {
    const r = await c(["#include <stdio.h>", "int x = ;"]);
    expect(r.exitCode).not.toBe(0);
    expect(r.stderr).toMatch(/error/);
    expect(r.generatedSource).toContain("int x = ;");
  });

  it("propagates the program exit code", async () => {
    const r = await c(["#include <stdlib.h>", "exit(7);"]);
    expect(r.exitCode).toBe(7);
  });

  it("enforces the 5 second timeout", async () => {
    const r = await c(["for(;;){}"]);
    expect(r.exitCode).toBe(124);
    expect(r.stderr).toContain("timed out");
    expect(r.executionTimeMs).toBeLessThan(9000);
  });

  it("cleans temp files", async () => {
    await c(["puts(\"x\");"]);
    expect(readdirSync(privateTmp)).toEqual([]);
  });
});

describe("JavaScript runner", () => {
  it("merges cells sequentially and hoists imports", async () => {
    const r = await js(["const a = 20;", "import os from 'node:os';\nconsole.log(a + 1, typeof os.platform);"]);
    expect(r.stdout).toBe("21 function\n");
    expect(r.exitCode).toBe(0);
  });

  it("captures stderr and exit code on a thrown error", async () => {
    const r = await js(["throw new Error('boom');"]);
    expect(r.exitCode).not.toBe(0);
    expect(r.stderr).toContain("boom");
  });

  it("times out infinite loops", async () => {
    const r = await js(["while(true){}"]);
    expect(r.exitCode).toBe(124);
  });
});

describe("TypeScript runner", () => {
  it("runs typed code with import type hoisted", async () => {
    const r = await ts(["const n: number = 4;", "import type { Stats } from 'node:fs';\nconst s: Stats | null = null;\nconsole.log(n * 2, s);"]);
    expect(r.stdout).toBe("8 null\n");
  });
});
