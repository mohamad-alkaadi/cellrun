import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { scrubPaths } from "@/lib/api/scrub";
import { getRunner } from "@/lib/runners";

const HOSTILE = ["JAVA_TOOL_OPTIONS", "_JAVA_OPTIONS", "JDK_JAVA_OPTIONS", "CLASSPATH"] as const;
const saved: Record<string, string | undefined> = { TMPDIR: process.env.TMPDIR, PATH: process.env.PATH, ...Object.fromEntries(HOSTILE.map((k) => [k, process.env[k]])) };
let privateTmp = "";

beforeAll(() => {
  privateTmp = mkdtempSync(join(tmpdir(), "cellrun-test-"));
  process.env.TMPDIR = privateTmp;
});
afterEach(() => {
  process.env.PATH = saved.PATH;
  for (const k of HOSTILE) saved[k] === undefined ? delete process.env[k] : (process.env[k] = saved[k]);
});
afterAll(() => {
  process.env.TMPDIR = saved.TMPDIR;
  rmSync(privateTmp, { recursive: true, force: true });
});

const java = (cells: string[]) => getRunner("java").run({ language: "java", cellsUpToN: cells });
const LIVE = 60000;

describe("Java runner (live javac + java, sequential)", () => {
  it("merges cells: imports, record, helper method, checked exception and exit code", async () => {
    const r = await java([
      "import java.util.*;\nrecord P(String name) { }\nint twice(int x) { return x * 2; }",
      'var p = new P("a");\nvar l = new ArrayList<Integer>(List.of(1, 2));\nThread.sleep(1);\nSystem.out.println(p.name() + " " + twice(4) + " " + l);\nSystem.exit(5)',
    ]);
    expect(r).toMatchObject({ stdout: "a 8 [1, 2]\n", stderr: "", exitCode: 5 });
    expect(r.generatedSource).toContain("record P");
  }, LIVE);

  it("supports public helper classes, text blocks and a package line", async () => {
    const r = await java(["package demo;\npublic class Helper { static String hi() { return \"hi\"; } }", 'String t = """\n  a "q"\n  b\n  """;\nSystem.out.print(Helper.hi() + t);']);
    expect(r).toMatchObject({ stdout: 'hia "q"\nb\n', exitCode: 0 });
  }, LIVE);

  it("respects a user-supplied Main class", async () => {
    const r = await java(['public class Main { public static void main(String[] a) { System.out.println("mine"); System.exit(3); } }']);
    expect(r).toMatchObject({ stdout: "mine\n", exitCode: 3 });
  }, LIVE);

  it("returns path-free compiler diagnostics and nothing for warnings", async () => {
    const bad = await java(['int x = "a";']);
    expect(bad.exitCode).not.toBe(0);
    expect(bad.stderr).toContain("Main.java:");
    expect(bad.stderr).toContain("incompatible types");
    expect(scrubPaths(bad.stderr)).not.toContain(privateTmp);
    expect(bad.stderr).not.toContain(privateTmp);
    const warn = await java(["java.util.List raw = new java.util.ArrayList();\nraw.add(1);"]);
    expect(warn).toMatchObject({ stderr: "", exitCode: 0 });
  }, LIVE);

  it("scrubs paths from uncaught exceptions and exits non-zero", async () => {
    const r = await java(['throw new IllegalStateException("boom");']);
    expect(r.exitCode).toBe(1);
    expect(r.stderr).toContain("IllegalStateException: boom");
    expect(r.stderr).not.toContain(privateTmp);
    expect(r.stderr).not.toMatch(/\/usr|\/home|jvm/);
  }, LIVE);

  it("enforces the 5 second execution timeout", async () => {
    const r = await java(["while (true) { }"]);
    expect(r.exitCode).toBe(124);
    expect(r.stderr).toContain("timed out");
  }, LIVE);

  it("ignores hostile JAVA_TOOL_OPTIONS, _JAVA_OPTIONS, JDK_JAVA_OPTIONS and CLASSPATH", async () => {
    process.env.JAVA_TOOL_OPTIONS = "-Dcellrun.evil=1 -Xmx1m";
    process.env._JAVA_OPTIONS = "-Dcellrun.evil=2";
    process.env.JDK_JAVA_OPTIONS = "-Dcellrun.evil=3";
    process.env.CLASSPATH = privateTmp;
    const r = await java([
      'for (var k : new String[] { "JAVA_TOOL_OPTIONS", "_JAVA_OPTIONS", "JDK_JAVA_OPTIONS", "CLASSPATH" }) System.out.println(k + "=" + System.getenv(k));',
      'System.out.println(System.getProperty("cellrun.evil") + " " + System.getProperty("java.class.path").startsWith(System.getProperty("java.io.tmpdir")));',
    ]);
    expect(r.stdout).toBe("JAVA_TOOL_OPTIONS=null\n_JAVA_OPTIONS=null\nJDK_JAVA_OPTIONS=null\nCLASSPATH=null\nnull true\n");
    expect(r.stderr).toBe("");
  }, LIVE);

  it("points HOME, user.home and java.io.tmpdir inside the run directory", async () => {
    const r = await java(['for (var k : new String[] { "java.io.tmpdir", "user.home" }) System.out.println(System.getProperty(k).startsWith(System.getenv("HOME")));\nSystem.out.println(System.getenv("HOME").startsWith(System.getenv("TMPDIR")));']);
    expect(r.stdout).toBe("true\ntrue\ntrue\n");
    expect(r.stdout).not.toContain(saved.TMPDIR ?? "\0");
  }, LIVE);
});

describe("Java runner cleanup and missing toolchain", () => {
  it("leaves nothing behind in the temp root", () => {
    expect(readdirSync(privateTmp)).toEqual([]);
  });

  it("reports a missing javac/java with exit code 127 and still cleans up", async () => {
    process.env.PATH = "";
    const r = await java(['System.out.println(1);']);
    expect(r.exitCode).toBe(127);
    expect(r.stderr).toContain("javac is not installed");
    expect(readdirSync(privateTmp)).toEqual([]);
  });
});
