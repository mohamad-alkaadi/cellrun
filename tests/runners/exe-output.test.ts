import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Language } from "@/lib/runners/types";

const calls: { command: string; args: string[] }[] = [];
vi.mock("@/lib/runners/sandbox", async (original) => ({
  ...(await original<typeof import("@/lib/runners/sandbox")>()),
  spawnLimited: vi.fn(async (command: string, args: string[]) => {
    calls.push({ command, args });
    return { stdout: "", stderr: "", exitCode: 0, timedOut: false, missingTool: false };
  }),
}));
vi.mock("@/lib/runners/toolchain", async (original) => ({
  ...(await original<typeof import("@/lib/runners/toolchain")>()),
  detectRustEdition: vi.fn(async () => "2024"),
  detectGoDirective: vi.fn(async () => "1.27"),
}));

const realPlatform = process.platform;
const setPlatform = (value: NodeJS.Platform) => Object.defineProperty(process, "platform", { value });
beforeEach(() => { calls.length = 0; });
afterEach(() => setPlatform(realPlatform));

async function run(language: Language) {
  const { getRunner } = await import("@/lib/runners");
  await getRunner(language).run({ language, cellsUpToN: [language === "go" ? "x := 1\n_ = x" : "1"] });
}

describe.each(["win32", "darwin", "linux"] as const)("compiled output name on %s", (platform) => {
  const exe = platform === "win32" ? "main.exe" : "main.out";
  it.each(["c", "cpp", "go", "rust"] as const)("%s compiles to and runs %s", async (language) => {
    setPlatform(platform);
    await run(language);
    const [compile, execute] = calls;
    expect(compile.args.join(" ")).toContain(exe);
    expect(compile.args.join(" ")).not.toContain(platform === "win32" ? "main.out" : "main.exe");
    expect(execute.command.endsWith(exe)).toBe(true);
    expect(execute.args).toEqual([]);
  });
});
