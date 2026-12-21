import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as sandbox from "@/lib/runners/sandbox";
import { detectDotnetTfm, detectGoDirective, detectJdkVersion, detectNodeVersion, detectRustEdition, resetToolchainCache } from "@/lib/runners/toolchain";
import {
  editionFromRustHelp,
  editionFromRustVersion,
  goDirectiveFromVersion,
  parseJdkVersion,
  parseNodeVersion,
  safeVersionLabel,
  stripsTypesByDefault,
  tfmFromSdkList,
} from "@/lib/runners/toolchain-parse";

const help = (list: string, stable?: string) =>
  `Options:\n    --edition <${list}>\n        Specify which edition. The default is 2015${stable ? ` and the latest stable edition is ${stable}` : ""}.\n`;

describe("rust edition parsing", () => {
  it("uses the latest stable edition from help, including hypothetical future ones", () => {
    expect(editionFromRustHelp(help("2015|2018|2021|2024|future", "2024"))).toBe("2024");
    expect(editionFromRustHelp(help("2015|2018|2021|2024|2027|future", "2027"))).toBe("2027");
  });

  it("falls back to the highest numeric year in the edition list", () => {
    expect(editionFromRustHelp(help("2015|2018|2021|2024|2027|future"))).toBe("2027");
    expect(editionFromRustHelp("    --edition 2015|2018\n")).toBe("2018");
    expect(editionFromRustHelp("nothing useful")).toBeUndefined();
  });

  it("maps old compilers by version and omits --edition below 1.31", () => {
    expect(editionFromRustVersion("rustc 1.93.1 (abc 2026-02-11)")).toBe("2024");
    expect(editionFromRustVersion("rustc 1.85.0")).toBe("2024");
    expect(editionFromRustVersion("rustc 1.84.1")).toBe("2021");
    expect(editionFromRustVersion("rustc 1.56.0")).toBe("2021");
    expect(editionFromRustVersion("rustc 1.40.0")).toBe("2018");
    expect(editionFromRustVersion("rustc 1.30.0")).toBe("");
    expect(editionFromRustVersion("rustc 2.0.0")).toBe("2024");
    expect(editionFromRustVersion("garbage")).toBeUndefined();
  });
});

describe("go, dotnet and node parsing", () => {
  it("extracts go major.minor across old, current and future toolchains", () => {
    expect(goDirectiveFromVersion("go version go1.29.0 linux/amd64")).toBe("1.29");
    expect(goDirectiveFromVersion("go version go1.20.4 linux/amd64")).toBe("1.20");
    expect(goDirectiveFromVersion("go version devel go1.30-abc Mon linux/amd64")).toBe("1.30");
    expect(goDirectiveFromVersion("nope")).toBeUndefined();
  });

  it("picks the highest installed SDK major, side by side", () => {
    const sdks = "8.0.404 [/usr/share/dotnet/sdk]\n10.0.115 [/usr/share/dotnet/sdk]\n9.0.100 [/usr/share/dotnet/sdk]\n";
    expect(tfmFromSdkList(sdks)).toBe("net10.0");
    expect(tfmFromSdkList("11.0.100 [/x]\n")).toBe("net11.0");
    expect(tfmFromSdkList("12.0.100-preview.1.2 [/x]\n8.0.1 [/x]\n")).toBe("net12.0");
    expect(tfmFromSdkList("3.1.426 [/x]\n")).toBeUndefined();
    expect(tfmFromSdkList("")).toBeUndefined();
  });

  it("knows which node releases strip types without flags", () => {
    const strips = (v: string) => stripsTypesByDefault(parseNodeVersion(v)!);
    expect([strips("v24.10.0"), strips("v22.18.0"), strips("v23.6.0"), strips("v26.0.0")]).toEqual([true, true, true, true]);
    expect([strips("v22.17.1"), strips("v23.5.0"), strips("v20.11.0"), strips("v18.0.0")]).toEqual([false, false, false, false]);
  });

  it("reduces version metadata to a path-free label", () => {
    expect(safeVersionLabel("rustc 1.93.1 (/home/anton/.rustup/bin)")).toBe("1.93.1");
    expect(safeVersionLabel("/home/anton/secret")).toBe("unknown");
  });
});

describe("jdk version parsing", () => {
  it("reads javac and java output across old, current and future JDKs", () => {
    expect(parseJdkVersion("javac 25.0.5.1")).toEqual({ major: 25, label: "25.0.5.1" });
    expect(parseJdkVersion('openjdk version "25.0.5.1" 2026-11-17\nOpenJDK Runtime')).toEqual({ major: 25, label: "25.0.5.1" });
    expect(parseJdkVersion("javac 31")).toEqual({ major: 31, label: "31" });
    expect(parseJdkVersion('openjdk version "26-ea" 2027-03-17')).toEqual({ major: 26, label: "26-ea" });
    expect(parseJdkVersion('java version "1.8.0_392"')).toEqual({ major: 8, label: "1.8.0_392" });
    expect(parseJdkVersion("javac 1.8.0_392")).toEqual({ major: 8, label: "1.8.0_392" });
    expect(parseJdkVersion("nothing")).toBeUndefined();
  });
});

describe("cached probes", () => {
  const spawn = vi.spyOn(sandbox, "spawnLimited");
  const reply = (stdout: string, extra = {}) =>
    ({ stdout, stderr: "", exitCode: 0, timedOut: false, missingTool: false, ...extra }) as Awaited<ReturnType<typeof sandbox.spawnLimited>>;

  beforeEach(() => {
    resetToolchainCache();
    spawn.mockReset();
  });
  afterEach(() => resetToolchainCache());

  it("probes lazily once and caches successes", async () => {
    spawn.mockResolvedValue(reply("go version go1.29.0 linux/amd64"));
    expect(await detectGoDirective()).toBe("1.29");
    expect(await detectGoDirective()).toBe("1.29");
    expect(spawn).toHaveBeenCalledTimes(1);
  });

  it("does not cache failures", async () => {
    spawn.mockResolvedValueOnce(reply("", { missingTool: true, exitCode: null }));
    expect(await detectGoDirective()).toBeUndefined();
    spawn.mockResolvedValueOnce(reply("go version go1.20.4 linux/amd64"));
    expect(await detectGoDirective()).toBe("1.20");
  });

  it("detects a future rustc edition and falls back to --version for old help text", async () => {
    spawn.mockResolvedValueOnce(reply(help("2015|2018|2021|2024|2027|future", "2027")));
    expect(await detectRustEdition({})).toBe("2027");
    resetToolchainCache();
    spawn.mockResolvedValueOnce(reply("no edition info")).mockResolvedValueOnce(reply("rustc 1.40.0"));
    expect(await detectRustEdition({})).toBe("2018");
  });

  it("probes the JDK once per tool, caches successes and retries a missing tool", async () => {
    spawn.mockResolvedValueOnce(reply("javac 25.0.5.1"));
    expect(await detectJdkVersion("javac")).toMatchObject({ major: 25 });
    expect(await detectJdkVersion("javac")).toMatchObject({ major: 25 });
    expect(spawn).toHaveBeenCalledTimes(1);
    spawn.mockResolvedValueOnce(reply("", { missingTool: true, exitCode: null }));
    expect(await detectJdkVersion("java")).toBeUndefined();
    spawn.mockResolvedValueOnce(reply('openjdk version "21.0.2"'));
    expect(await detectJdkVersion("java")).toMatchObject({ major: 21 });
  });

  it("detects dotnet and node versions", async () => {
    spawn.mockResolvedValueOnce(reply("10.0.115 [/a]\n12.0.100 [/b]\n"));
    expect(await detectDotnetTfm()).toBe("net12.0");
    spawn.mockResolvedValueOnce(reply("v20.1.0\n"));
    expect(await detectNodeVersion()).toMatchObject({ major: 20, label: "v20.1.0" });
  });
});
