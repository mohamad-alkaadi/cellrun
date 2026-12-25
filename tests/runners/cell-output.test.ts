import { describe, expect, it } from "vitest";
import { getRunner } from "@/lib/runners";
import type { Language } from "@/lib/runners/types";

/** One cell list per scenario, written in each language. */
interface Snippets {
  /** Cell 1 prints "hello%s hi%d", cell 2 only defines a function. */
  declareOnly: string[];
  /** Cell 1 prints hello and declares x = 2, cell 2 prints x * 3. */
  sharedVariable: string[];
  /** Cell 1 prints A, cell 2 defines a helper that prints H, cell 3 calls it. */
  helper: string[];
  /** Cell 1 prints "before" and exits with status 1, cell 2 would print "after". */
  earlyExit: string[];
  /** Cell 2 defines its own entry point and prints "hi". */
  ownMain: string[];
}

const SNIPPETS: Record<Language, Snippets> = {
  c: {
    declareOnly: ['printf("%s", "hello%s hi%d");', "int f(int a) { return a; }"],
    sharedVariable: ['printf("hello"); int x = 2;', 'printf("%d", x * 3);'],
    helper: ['printf("A");', 'void helper(void) { printf("H"); }', "helper();"],
    earlyExit: ['#include <stdlib.h>\nprintf("before"); exit(1);', 'printf("after");'],
    ownMain: ["#include <stdio.h>\nint f(void) { return 1; }", 'int main(void) { printf("hi"); return 0; }'],
  },
  cpp: {
    declareOnly: ['#include <iostream>\nstd::cout << "hello%s hi%d";', "int f(int a) { return a; }"],
    sharedVariable: ['#include <iostream>\nstd::cout << "hello"; int x = 2;', "std::cout << x * 3;"],
    helper: ['#include <iostream>\nstd::cout << "A";', 'void helper() { std::cout << "H"; }', "helper();"],
    earlyExit: ['#include <iostream>\n#include <cstdlib>\nstd::cout << "before"; std::exit(1);', 'std::cout << "after";'],
    ownMain: ["#include <iostream>\nint f() { return 1; }", 'int main() { std::cout << "hi"; }'],
  },
  go: {
    declareOnly: ['import "fmt"\nfmt.Print("hello%s hi%d")', "func f(a int) int { return a }"],
    sharedVariable: ['import "fmt"\nfmt.Print("hello")\nx := 2', "fmt.Print(x * 3)"],
    helper: ['import "fmt"\nfmt.Print("A")', 'func helper() { fmt.Print("H") }', "helper()"],
    earlyExit: ['import ("fmt"; "os")\nfmt.Print("before")\nos.Exit(1)', 'fmt.Print("after")'],
    ownMain: ['import "fmt"\nfunc f() int { return 1 }', 'func main() { fmt.Print("hi") }'],
  },
  rust: {
    declareOnly: ['print!("hello%s hi%d");', "fn f(a: i32) -> i32 { a }"],
    sharedVariable: ['print!("hello"); let x = 2;', 'print!("{}", x * 3);'],
    helper: ['print!("A");', 'fn helper() { print!("H"); }', "helper();"],
    earlyExit: ['print!("before"); std::process::exit(1);', 'print!("after");'],
    ownMain: ["fn f() -> i32 { 1 }", 'fn main() { print!("hi"); }'],
  },
  csharp: {
    declareOnly: ['Console.Write("hello%s hi%d");', "int F(int a) { return a; }"],
    sharedVariable: ['Console.Write("hello"); int x = 2;', "Console.Write(x * 3);"],
    helper: ['Console.Write("A");', 'void Helper() { Console.Write("H"); }', "Helper();"],
    earlyExit: ['Console.Write("before"); Environment.Exit(1);', 'Console.Write("after");'],
    ownMain: ["int F() { return 1; }", 'static void Main() { Console.Write("hi"); }'],
  },
  java: {
    declareOnly: ['System.out.print("hello%s hi%d");', "int f(int a) { return a; }"],
    sharedVariable: ['System.out.print("hello"); int x = 2;', "System.out.print(x * 3);"],
    helper: ['System.out.print("A");', 'void helper() { System.out.print("H"); }', "helper();"],
    earlyExit: ['System.out.print("before"); System.exit(1);', 'System.out.print("after");'],
    ownMain: ["int f() { return 1; }", 'public static void main(String[] args) { System.out.print("hi"); }'],
  },
  javascript: {
    declareOnly: ['process.stdout.write("hello%s hi%d");', "function f(a) { return a; }"],
    sharedVariable: ['process.stdout.write("hello"); const x = 2;', "process.stdout.write(String(x * 3));"],
    helper: ['process.stdout.write("A");', 'function helper() { process.stdout.write("H"); }', "helper();"],
    earlyExit: ['process.stdout.write("before"); process.exit(1);', 'process.stdout.write("after");'],
    ownMain: [],
  },
  typescript: {
    declareOnly: ['process.stdout.write("hello%s hi%d");', "function f(a: number): number { return a; }"],
    sharedVariable: ['process.stdout.write("hello"); const x: number = 2;', "process.stdout.write(String(x * 3));"],
    helper: ['process.stdout.write("A");', 'function helper(): void { process.stdout.write("H"); }', "helper();"],
    earlyExit: ['process.stdout.write("before"); process.exit(1);', 'process.stdout.write("after");'],
    ownMain: [],
  },
};

const LIVE = 90_000;
const run = (language: Language, cells: string[]) => getRunner(language).run({ language, cellsUpToN: cells });
const LANGS = Object.keys(SNIPPETS) as Language[];

describe.each(LANGS)("%s per-cell output", (language) => {
  const s = SNIPPETS[language];

  it("a declaration-only cell gets an empty slice and no marker leaks", async () => {
    const r = await run(language, s.declareOnly);
    expect(r).toMatchObject({ exitCode: 0, cellOutputs: ["hello%s hi%d", ""], stdout: "hello%s hi%d" });
    expect(r.stoppedAt).toBeUndefined();
    expect(r.generatedSource + r.stdout + r.stderr).not.toContain("@@cr-");
  }, LIVE);

  it("a variable from cell 1 is visible in cell 2, each cell shows only its own output", async () => {
    const r = await run(language, s.sharedVariable);
    expect(r).toMatchObject({ exitCode: 0, cellOutputs: ["hello", "6"] });
  }, LIVE);

  it("a helper defined in cell 2 and called in cell 3 prints into cell 3", async () => {
    const r = await run(language, s.helper);
    expect(r).toMatchObject({ exitCode: 0, cellOutputs: ["A", "", "H"] });
  }, LIVE);

  it("an early exit keeps the output so far, the exit code, and marks where it stopped", async () => {
    const r = await run(language, s.earlyExit);
    expect(r).toMatchObject({ exitCode: 1, cellOutputs: ["before", ""], stoppedAt: 0 });
    expect(r.generatedSource).not.toContain("@@cr-");
  }, LIVE);

  it.skipIf(s.ownMain.length === 0)("a user-written main still works and owns the output", async () => {
    const r = await run(language, s.ownMain);
    expect(r).toMatchObject({ exitCode: 0, stdout: "hi", cellOutputs: ["", "hi"] });
  }, LIVE);

  it("compile or syntax errors keep exact diagnostics and no per-cell data", async () => {
    const r = await run(language, ["@@@ this is not valid code ###"]);
    expect(r.exitCode).not.toBe(0);
    expect(r.cellOutputs).toBeUndefined();
    expect(r.stderr).not.toContain("@@cr-");
  }, LIVE);
});

describe("C: buffered printf and unbuffered write(1) stay inside their own cell", () => {
  it("keeps output strictly ordered across adjacent cells", async () => {
    const r = await run("c", [
      '#include <unistd.h>\nprintf("a");',
      'write(1, "b", 1);',
      'printf("c"); fflush(stdout);\nwrite(1, "d", 1);',
      'printf("e");',
    ]);
    expect(r).toMatchObject({ exitCode: 0, cellOutputs: ["a", "b", "cd", "e"], stdout: "abcde" });
  }, LIVE);

  it("never alters %, quotes, backslashes or a missing trailing newline", async () => {
    const r = await run("c", ['printf("%s", "100%% \\"q\\" \\\\ end");', 'printf("tail\\n"); printf("no newline");']);
    expect(r.cellOutputs).toEqual(['100%% "q" \\ end', "tail\nno newline"]);
  }, LIVE);
});

describe("generated source panel", () => {
  it("contains no internal marker or helper statement", async () => {
    for (const language of LANGS) {
      const r = await run(language, SNIPPETS[language].helper);
      expect(r.generatedSource).not.toMatch(/@@cr-|__cr_os|fputs\("@@/);
    }
  }, 6 * LIVE);
});
