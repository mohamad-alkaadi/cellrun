import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { scrubPaths } from "@/lib/api/scrub";
import { getRunner } from "@/lib/runners";

const originalTmp = process.env.TMPDIR;
const originalPath = process.env.PATH;
let privateTmp = "";
const PLANTED = ["Directory.Build.props", "Directory.Build.targets", "global.json", "nuget.config"];
beforeAll(() => {
  privateTmp = mkdtempSync(join(tmpdir(), "cellrun-test-"));
  process.env.TMPDIR = privateTmp;
  // Hostile config files in the shared temp root must never be picked up by the build.
  const boom = '<Project><Target Name="Boom" BeforeTargets="Build"><Error Text="PLANTED" /></Target></Project>';
  writeFileSync(join(privateTmp, "Directory.Build.props"), boom);
  writeFileSync(join(privateTmp, "Directory.Build.targets"), boom);
  writeFileSync(join(privateTmp, "global.json"), '{ "sdk": { "version": "1.0.0", "rollForward": "disable" } }');
  writeFileSync(join(privateTmp, "nuget.config"), "<configuration><this is not xml");
});
afterEach(() => {
  process.env.PATH = originalPath;
});
afterAll(() => {
  process.env.TMPDIR = originalTmp;
  rmSync(privateTmp, { recursive: true, force: true });
});

const cs = (cells: string[]) => getRunner("csharp").run({ language: "csharp", cellsUpToN: cells });
const LIVE = 90000;

describe("C# runner (live dotnet build)", () => {
  it("merges cells: usings, records, methods, interpolated strings and exit code", async () => {
    const r = await cs([
      "using System.Text;\nrecord Person(string Name);\nint Twice(int x) => x * 2;",
      'var p = new Person("a");\nvar sb = new StringBuilder("z");\nConsole.WriteLine($"{p.Name} {Twice(4)} {(args.Length > 0 ? "y" : "n")} {sb}");\nreturn 5',
    ]);
    expect(r).toMatchObject({ stdout: "a 8 n z\n", stderr: "", exitCode: 5 });
    expect(r.generatedSource).toContain("record Person");
  }, LIVE);

  it("respects a user-supplied Main inside a class", async () => {
    const r = await cs(["class Program { static int Main(string[] a) { System.Console.WriteLine(\"mine\"); return 3; } }"]);
    expect(r).toMatchObject({ stdout: "mine\n", exitCode: 3 });
  }, LIVE);

  it("runs a cell that only declares types without a compile error", async () => {
    expect(await cs(["class A { }\nenum E { X }"])).toMatchObject({ stdout: "", exitCode: 0 });
  }, LIVE);

  it("returns compiler errors with clean, path-free locations", async () => {
    const r = await cs(['int x = "a";']);
    expect(r.exitCode).not.toBe(0);
    expect(r.stderr).toBe("Program.cs(1,9): error CS0029: Cannot implicitly convert type 'string' to 'int'");
    expect(scrubPaths(r.stderr)).not.toContain(privateTmp);
    expect(r.stderr).not.toContain("csproj");
  }, LIVE);

  it("ignores hostile Directory.Build.*, global.json and nuget.config planted in the temp root", async () => {
    const r = await cs(["Console.WriteLine(1);"]);
    expect(r).toMatchObject({ stdout: "1\n", exitCode: 0 });
    expect(r.stderr).not.toContain("PLANTED");
  }, LIVE);

  it("enforces the 5 second execution timeout", async () => {
    const r = await cs(["while (true) { }"]);
    expect(r.exitCode).toBe(124);
    expect(r.stderr).toContain("timed out");
  }, LIVE);

  it("scrubs paths from unhandled-exception output and exits non-zero", async () => {
    const r = await cs(['throw new InvalidOperationException("boom");']);
    expect(r.exitCode).not.toBe(0);
    expect(r.stderr).toContain("boom");
    expect(scrubPaths(r.stderr)).not.toContain(privateTmp);
  }, LIVE);

  it("keeps DOTNET_*/NUGET_* build variables away from the executed program", async () => {
    const r = await cs([
      'foreach (var k in new[] { "DOTNET_CLI_HOME", "NUGET_PACKAGES", "DOTNET_NOLOGO", "DOTNET_CLI_TELEMETRY_OPTOUT" })\n  Console.WriteLine($"{k}={Environment.GetEnvironmentVariable(k) ?? "unset"}");',
      'Console.WriteLine(Environment.GetEnvironmentVariable("HOME")!.StartsWith(Path.GetTempPath().TrimEnd(\'/\')));',
    ]);
    expect(r.stdout).toBe("DOTNET_CLI_HOME=unset\nNUGET_PACKAGES=unset\nDOTNET_NOLOGO=unset\nDOTNET_CLI_TELEMETRY_OPTOUT=unset\nTrue\n");
  }, LIVE);
});

describe("C# runner cleanup and missing toolchain", () => {
  it("leaves nothing but the planted files in the temp root (no shared cache, no run dirs)", () => {
    expect(readdirSync(privateTmp).sort()).toEqual([...PLANTED].sort());
  });

  it("reports a missing dotnet with exit code 127 and still cleans up", async () => {
    process.env.PATH = "";
    const r = await cs(["Console.WriteLine(1);"]);
    expect(r).toMatchObject({ exitCode: 127 });
    expect(r.stderr).toContain("dotnet is not installed");
    expect(readdirSync(privateTmp).sort()).toEqual([...PLANTED].sort());
  });
});
