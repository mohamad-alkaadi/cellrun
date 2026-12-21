import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { getRunner } from "@/lib/runners";
import type { Language } from "@/lib/runners/types";
import { editionFromRustHelp, goDirectiveFromVersion, parseJdkVersion, tfmFromSdkList } from "@/lib/runners/toolchain-parse";

const out = (cmd: string, args: string[]) => {
  const r = spawnSync(cmd, args, { encoding: "utf8" });
  return r.error ? undefined : `${r.stdout}${r.stderr}`;
};
const run = (language: Language, ...cells: string[]) => getRunner(language).run({ language, cellsUpToN: cells });

const rustHelp = out("rustc", ["--help"]);
const rustEdition = rustHelp ? Number(editionFromRustHelp(rustHelp) ?? 0) : 0;
const goVersion = goDirectiveFromVersion(out("go", ["version"]) ?? "");
const jdkMajor = parseJdkVersion(out("javac", ["-version"]) ?? "")?.major;
const dotnetTfm = tfmFromSdkList(out("dotnet", ["--list-sdks"]) ?? "");

describe("live runners with auto-detected toolchains", () => {
  it("C and C++ compile with the compiler's default standard", async () => {
    const c = await run("c", '#include <stdio.h>\nprintf("%d\\n", __STDC_VERSION__ > 0);');
    const cpp = await run("cpp", '#include <iostream>\nstd::cout << (__cplusplus > 0) << "\\n";');
    expect([c.stdout, cpp.stdout]).toEqual(["1\n", "1\n"]);
  });

  it.runIf(rustEdition > 0)("Rust compiles with the newest installed edition", async () => {
    expect((await run("rust", 'println!("hi");')).stdout).toBe("hi\n");
  });

  it.runIf(rustEdition >= 2024)("Rust 2024 is active (`gen` is a reserved keyword)", async () => {
    expect((await run("rust", "let r#gen = 5;\nprintln!(\"{}\", r#gen);")).stdout).toBe("5\n");
    expect((await run("rust", "let gen = 5;\nprintln!(\"{}\", gen);")).exitCode).not.toBe(0);
  });

  it.runIf(goVersion !== undefined && Number(goVersion.split(".")[1]) >= 22)("Go uses per-iteration loop variables (go.mod tracks the toolchain)", async () => {
    const r = await run("go", 'import "fmt"', 'var fs []func() int\nfor i := 0; i < 3; i++ { fs = append(fs, func() int { return i }) }\nfor _, f := range fs { fmt.Print(f(), " ") }');
    expect(r.stdout.trim()).toBe("0 1 2");
  });

  it.runIf(dotnetTfm !== undefined)("C# targets the highest installed SDK", async () => {
    const r = await run("csharp", "Console.WriteLine(Environment.Version.Major);");
    expect(r.stdout.trim()).toBe(dotnetTfm!.replace(/^net(\d+)\..*/, "$1"));
  });

  it.runIf(jdkMajor !== undefined)("Java runs on the installed JDK's default language level", async () => {
    const r = await run("java", "System.out.println(Runtime.version().feature());");
    expect(r.stdout.trim()).toBe(String(jdkMajor));
  });

  it("JavaScript and TypeScript run on the installed node", async () => {
    expect((await run("javascript", "console.log(1+1)")).stdout).toBe("2\n");
    expect((await run("typescript", "const x: number = 3;\nconsole.log(x)")).stdout).toBe("3\n");
  });
});
