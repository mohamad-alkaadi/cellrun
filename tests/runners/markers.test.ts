import { describe, expect, it } from "vitest";
import { buildCBuilt } from "@/lib/runners/c-source";
import { buildCppBuilt } from "@/lib/runners/cpp-source";
import { buildCSharpBuilt } from "@/lib/runners/csharp-source";
import { buildGoBuilt } from "@/lib/runners/go-source";
import { buildJavaBuilt } from "@/lib/runners/java-source";
import { buildJsBuilt } from "@/lib/runners/js-source";
import { finishRun, marker, planRun, sliceOutputs, withMarkers, type Builder } from "@/lib/runners/markers";
import { buildRustBuilt } from "@/lib/runners/rust-source";
import type { RunResult } from "@/lib/runners/types";

const T = "abc123";
const m = (i: number) => marker(T, i);
const raw = (stdout: string, extra: Partial<RunResult> = {}): RunResult => ({ stdout, stderr: "", exitCode: 0, generatedSource: "marked", executionTimeMs: 1, ...extra });
const plan = (count: number, owner: number | null = null) => ({ token: T, count, owner, clean: "clean source" });

describe("marker text", () => {
  it("is printable and free of characters that need escaping in any string literal", () => {
    expect(marker("0f", 12)).toBe("@@cr-0f-12@@");
    expect(marker("0f", 12)).not.toMatch(/[%"'\\{}`$\n]/);
  });

  it("planRun uses a fresh 128-bit hex token each time", () => {
    const build: Builder = (cells, token) => ({ source: `${token ?? "clean"}:${cells.length}`, mainOwner: null });
    const a = planRun(["x"], build);
    const b = planRun(["x"], build);
    expect(a.plan.token).toMatch(/^[0-9a-f]{32}$/);
    expect(a.plan.token).not.toBe(b.plan.token);
    expect(a.plan.clean).toBe("clean:1");
  });
});

describe("sliceOutputs", () => {
  it("keeps %, quotes, backslashes and missing trailing newlines untouched", () => {
    const out = `${m(0)}hello%s hi%d "q" \\n${m(1)}${m(2)}6`;
    expect(sliceOutputs(out, T, 3)).toMatchObject({ outputs: ['hello%s hi%d "q" \\n', "", "6"], reached: 3 });
  });

  it("gives text before the first marker to cell 0 and ignores other tokens", () => {
    const { outputs, clean } = sliceOutputs(`pre${m(0)}a${m(1)}b@@cr-other-1@@`, T, 2);
    expect(outputs).toEqual(["prea", "b@@cr-other-1@@"]);
    expect(clean).toBe("preab@@cr-other-1@@");
  });

  it("reports how far the program got", () => {
    expect(sliceOutputs(`${m(0)}a${m(1)}b`, T, 4).reached).toBe(2);
  });
});

describe("finishRun", () => {
  it("returns marker-free stdout, the clean source and per-cell output", () => {
    const r = finishRun(raw(`${m(0)}hello${m(1)}`), plan(2));
    expect(r).toMatchObject({ stdout: "hello", generatedSource: "clean source", cellOutputs: ["hello", ""] });
    expect(r.stoppedAt).toBeUndefined();
  });

  it("marks where an early or failed run stopped and keeps stderr and the exit code", () => {
    const r = finishRun(raw(`${m(0)}before${m(1)}mid`, { exitCode: 1, stderr: "boom" }), plan(3));
    expect(r).toMatchObject({ cellOutputs: ["before", "mid", ""], stoppedAt: 1, exitCode: 1, stderr: "boom" });
    expect(finishRun(raw(`${m(0)}x`), plan(2)).stoppedAt).toBe(0);
  });

  it("attributes everything to the cell that owns a user-written main", () => {
    expect(finishRun(raw("hi"), plan(3, 1)).cellOutputs).toEqual(["", "hi", ""]);
    expect(finishRun(raw("hi", { exitCode: 2 }), plan(3, 1)).stoppedAt).toBe(1);
  });

  it("leaves cellOutputs unset for compile errors", () => {
    expect(finishRun(raw("", { exitCode: 1, stderr: "error: x" }), plan(2)).cellOutputs).toBeUndefined();
    expect(finishRun(raw("", { exitCode: 1, stderr: "error: x" }), plan(2, 0)).cellOutputs).toBeUndefined();
  });
});

describe("withMarkers", () => {
  it("glues each marker to the first statement of its cell and hands empty cells' markers to the next", () => {
    const out = withMarkers([["a;", "b;"], [], ["c;"]], T, (t) => `M(${t});`);
    expect(out).toEqual([`M(${m(0)}); a;`, "b;", `M(${m(1)}); M(${m(2)}); c;`]);
  });

  it("emits trailing markers on their own and nothing without a token", () => {
    expect(withMarkers([["a;"], []], T, (t) => `M(${t});`).at(-1)).toBe(`M(${m(1)});`);
    expect(withMarkers([["a;"], ["b;"]], undefined, () => "x")).toEqual(["a;", "b;"]);
  });
});

const CELLS: Record<string, [Builder, string[]]> = {
  c: [buildCBuilt, ['printf("a");', "int f(int a) { return a; }", "f(1);"]],
  cpp: [buildCppBuilt, ['std::cout << "a";', "int f(int a) { return a; }", "f(1);"]],
  go: [buildGoBuilt, ['fmt.Print("a")', "func f(a int) int { return a }", "f(1)"]],
  rust: [buildRustBuilt, ['print!("a");', "fn f(a: i32) -> i32 { a }", "f(1)"]],
  csharp: [buildCSharpBuilt, ['Console.Write("a");', "int F(int a) { return a; }", "F(1);"]],
  java: [buildJavaBuilt, ['System.out.print("a");', "int f(int a) { return a; }", "f(1);"]],
  javascript: [buildJsBuilt, ['process.stdout.write("a");', "function f(a) { return a; }", "f(1);"]],
};

describe.each(Object.entries(CELLS))("%s builder", (_name, [build, cells]) => {
  it("injects one marker per cell, in order, only when a token is given", () => {
    const { source } = build(cells, T);
    const positions = [0, 1, 2].map((i) => source.indexOf(m(i)));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(build(cells).source).not.toContain("@@cr-");
  });

  it("keeps every line of the clean source on the same line number", () => {
    const marked = build(cells, T).source.replace(/^[\s\S]*?#line 1\n/, "");
    const lineOf = (src: string, text: string) => src.slice(0, src.indexOf(text)).split("\n").length;
    expect(lineOf(marked, "f(1)")).toBe(lineOf(build(cells).source, "f(1)"));
    expect(marked.split("\n").length).toBe(build(cells).source.split("\n").length);
  });

  it("does not inject markers around a user-written main", () => {
    expect(build(cells, T).mainOwner).toBeNull();
  });
});

describe("user-written entry points", () => {
  const MAINS: [string, Builder, string[]][] = [
    ["c", buildCBuilt, ["int f(void) { return 1; }", 'int main(void) { printf("hi"); return 0; }']],
    ["cpp", buildCppBuilt, ["int f() { return 1; }", 'int main() { std::cout << "hi"; }']],
    ["go", buildGoBuilt, ["func f() int { return 1 }", 'func main() { fmt.Print("hi") }']],
    ["rust", buildRustBuilt, ["fn f() -> i32 { 1 }", 'fn main() { print!("hi"); }']],
    ["csharp", buildCSharpBuilt, ["int F() { return 1; }", 'static void Main() { Console.Write("hi"); }']],
    ["java", buildJavaBuilt, ["int f() { return 1; }", 'public static void main(String[] args) { System.out.print("hi"); }']],
  ];
  it.each(MAINS)("%s: the cell with main owns the output and gets no markers", (_n, build, cells) => {
    const built = build(cells, T);
    expect(built.mainOwner).toBe(1);
    expect(built.source).not.toContain("@@cr-");
  });
});
