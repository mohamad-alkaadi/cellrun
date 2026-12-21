import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { getRunner } from "@/lib/runners";
import { scrubPaths } from "@/lib/api/scrub";

const originalTmp = process.env.TMPDIR;
const originalPath = process.env.PATH;
let privateTmp = "";
beforeAll(() => {
  privateTmp = mkdtempSync(join(tmpdir(), "cellrun-test-"));
  process.env.TMPDIR = privateTmp;
});
afterEach(() => {
  process.env.PATH = originalPath;
});
afterAll(() => {
  process.env.TMPDIR = originalTmp;
  rmSync(privateTmp, { recursive: true, force: true });
});

const cpp = (cells: string[]) => getRunner("cpp").run({ language: "cpp", cellsUpToN: cells });
const go = (cells: string[]) => getRunner("go").run({ language: "go", cellsUpToN: cells });
const cacheName = `cellrun-gocache${process.getuid?.() ?? ""}`;
const leftovers = () => readdirSync(privateTmp).filter((n) => n !== cacheName);

describe("C++ runner", () => {
  it("runs templates, classes, namespaces and using across cells", async () => {
    const r = await cpp([
      "#include <iostream>\n#include <vector>\nusing namespace std;\ntemplate<typename T> T add(T a, T b) { return a + b; }",
      "class Counter { public: int n = 0; void inc() { n++; } };\nnamespace util { int twice(int x) { return x * 2; } }",
      "Counter c; c.inc(); c.inc();\nvector<int> v{1, 2};\ncout << add(1, 2) << util::twice(c.n) << v.size() << endl;",
    ]);
    expect(r).toMatchObject({ stdout: "342\n", exitCode: 0 });
    expect(r.generatedSource).toContain("int main()");
  });

  it("handles qualified and overloaded definitions above main", async () => {
    const r = await cpp([
      "#include <iostream>\nstruct S { int f(int x); };\nint S::f(int x) { return x + 1; }\nint area(int a) { return a; }\nint area(int a, int b) { return a * b; }",
      "S s; std::cout << s.f(1) << area(2) << area(2, 3);",
    ]);
    expect(r.stdout).toBe("226");
  });

  it("returns compiler errors, scrubbed of the temp path", async () => {
    const r = await cpp(["#include <iostream>", "int x = ;"]);
    expect(r.exitCode).not.toBe(0);
    expect(r.stderr).toMatch(/error/);
    expect(scrubPaths(r.stderr)).not.toContain(privateTmp);
  });

  it("enforces the 5 second timeout and propagates exit codes", async () => {
    const slow = await cpp(["for(;;){}"]);
    expect(slow.exitCode).toBe(124);
    expect(slow.stderr).toContain("timed out");
    expect((await cpp(["#include <cstdlib>", "std::exit(7);"])).exitCode).toBe(7);
  });

  it("cleans temp files and reports a missing g++", async () => {
    process.env.PATH = "";
    const r = await cpp(["int x = 1;"]);
    expect(r).toMatchObject({ exitCode: 127 });
    expect(r.stderr).toContain("g++ is not installed");
    expect(leftovers()).toEqual([]);
  });
});

describe("Go runner", () => {
  it("merges cells with multi-line imports, types and raw strings", async () => {
    const r = await go([
      'import (\n\t"fmt"\n\t"strings"\n)\ntype P struct{ Name string }\nfunc (p P) Hi() string { return "hi " + p.Name }',
      'import "fmt"\nraw := `a\\nb {`\nfmt.Println(P{"x"}.Hi(), strings.ToUpper("q"), raw)',
    ]);
    expect(r).toMatchObject({ stdout: "hi x Q a\\nb {\n", exitCode: 0 });
    expect(r.generatedSource).toContain("func main()");
  });

  it("respects a user-supplied func main", async () => {
    const r = await go(['import "fmt"\nfunc main() { fmt.Println("mine") }']);
    expect(r.stdout).toBe("mine\n");
  });

  it("propagates exit codes and scrubs compiler diagnostics", async () => {
    expect((await go(['import "os"\nos.Exit(7)'])).exitCode).toBe(7);
    const bad = await go(["x := "]);
    expect(bad.exitCode).not.toBe(0);
    expect(scrubPaths(bad.stderr)).not.toContain(privateTmp);
  });

  it("enforces the 5 second timeout", async () => {
    const r = await go(["for {}"]);
    expect(r.exitCode).toBe(124);
    expect(r.stderr).toContain("timed out");
  });

  it("keeps the build cache outside the per-run dir and removes run dirs", async () => {
    await go(["println(1)"]);
    expect(existsSync(join(privateTmp, cacheName))).toBe(true);
    expect(leftovers()).toEqual([]);
  });

  it("does not pass GOCACHE or other Go env to the executed binary", async () => {
    const r = await go(['import (\n\t"fmt"\n\t"os"\n)\nfmt.Printf("[%s][%s]", os.Getenv("GOCACHE"), os.Getenv("GOPATH"))']);
    expect(r.stdout).toBe("[][]");
  });

  it("refuses an unsafe pre-existing cache (symlink or loose mode) and still runs", async () => {
    const target = mkdtempSync(join(privateTmp, "evil-"));
    rmSync(join(privateTmp, cacheName), { recursive: true, force: true });
    symlinkSync(target, join(privateTmp, cacheName));
    expect((await go(["println(1)"])).exitCode).toBe(0);
    expect(readdirSync(target)).toEqual([]);
    unlinkSync(join(privateTmp, cacheName));
    mkdirSync(join(privateTmp, cacheName), { mode: 0o777 });
    expect((await go(["println(1)"])).exitCode).toBe(0);
    rmSync(join(privateTmp, cacheName), { recursive: true, force: true });
  });

  it("reports a missing go toolchain", async () => {
    process.env.PATH = "";
    const r = await go(["println(1)"]);
    expect(r).toMatchObject({ exitCode: 127 });
    expect(r.stderr).toContain("go is not installed");
  });
});
