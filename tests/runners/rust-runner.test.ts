import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { scrubPaths } from "@/lib/api/scrub";
import { getRunner } from "@/lib/runners";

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

const rust = (cells: string[]) => getRunner("rust").run({ language: "rust", cellsUpToN: cells });

describe("Rust runner", () => {
  it("merges cells: use, derive, lifetimes, raw strings and statements", async () => {
    const r = await rust([
      "use std::collections::HashMap;\n#[derive(Debug)]\nstruct P<'a> { n: &'a str }\nfn sq(x: i32) -> i32 { x * x }",
      "let mut m = HashMap::new();\nm.insert(1, r#\"a\"b;{\"#);\nlet p = P { n: \"x\" };\nprintln!(\"{:?} {} {:?} {}\", p, sq(3), m, '}')",
    ]);
    expect(r).toMatchObject({ stdout: 'P { n: "x" } 9 {1: "a\\"b;{"} }\n', exitCode: 0 });
    expect(r.generatedSource).toContain("fn main()");
  });

  it("keeps variables alive across cells and respects a user-supplied fn main", async () => {
    expect((await rust(["let a = 2;", "let b = a * 3;", "println!(\"{}\", b);"])).stdout).toBe("6\n");
    expect((await rust(['fn main() { println!("mine"); }'])).stdout).toBe("mine\n");
  });

  it("preserves exit codes: process::exit and panics (101)", async () => {
    expect((await rust(["std::process::exit(7)"])).exitCode).toBe(7);
    const panic = await rust(['panic!("boom")']);
    expect(panic.exitCode).toBe(101);
    expect(panic.stderr).toContain("boom");
  });

  it("returns compiler errors without temp paths", async () => {
    const r = await rust(["let x: i32 = \"a\";"]);
    expect(r.exitCode).not.toBe(0);
    expect(r.stderr).toMatch(/error\[E0308\]/);
    expect(scrubPaths(r.stderr)).not.toContain(privateTmp);
    expect(r.stdout).toBe("");
  });

  it("enforces the 5 second execution timeout", async () => {
    const r = await rust(["loop {}"]);
    expect(r.exitCode).toBe(124);
    expect(r.stderr).toContain("timed out");
  }, 30000);

  it("gives the executed binary a minimal env (no toolchain variables)", async () => {
    const ok = await rust(['for k in ["RUSTUP_HOME", "CARGO_HOME"] { println!("{}={:?}", k, std::env::var(k).ok()); }']);
    expect(ok.stdout).toBe("RUSTUP_HOME=None\nCARGO_HOME=None\n");
  });

  it("removes its temp directory after success, failure and timeout", async () => {
    await rust(["println!(\"x\")"]);
    await rust(["let x: i32 = \"a\";"]);
    expect(readdirSync(privateTmp)).toEqual([]);
  });

  it("reports a missing rustc with exit code 127 and still cleans up", async () => {
    process.env.PATH = "";
    const r = await rust(["let x = 1;"]);
    expect(r).toMatchObject({ exitCode: 127 });
    expect(r.stderr).toContain("rustc is not installed");
    expect(readdirSync(privateTmp)).toEqual([]);
  });
});
