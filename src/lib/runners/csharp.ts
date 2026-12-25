import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { BARRIER_FILES, buildCsproj, NUGET_CONFIG, parseBuildErrors } from "./csharp-project";
import { buildCSharpBuilt } from "./csharp-source";
import { RUN_TIMEOUT_MS, normalizeProc, toRunResult } from "./finalize";
import { runPlanned } from "./markers";
import { spawnLimited, withTempDir } from "./sandbox";
import { detectDotnetTfm } from "./toolchain";
import type { LanguageRunner, RunResult } from "./types";

/** `dotnet build` needs ~8s even for hello world; stays under the route's 30s with the 5s run. */
const DOTNET_BUILD_TIMEOUT_MS = 20000;

/**
 * Environment for the build step only. Every writable location lives inside the
 * per-run temp dir (mode 0700, owned by us), so there is no shared cache to poison.
 */
function buildEnv(dir: string): Record<string, string> {
  return {
    HOME: dir,
    TMPDIR: dir,
    DOTNET_CLI_HOME: join(dir, "dotnet-home"),
    NUGET_PACKAGES: join(dir, "nuget"),
    DOTNET_CLI_TELEMETRY_OPTOUT: "1",
    DOTNET_NOLOGO: "1",
    DOTNET_SKIP_FIRST_TIME_EXPERIENCE: "1",
    DOTNET_CLI_USE_MSBUILD_SERVER: "0",
    DOTNET_GENERATE_ASPNET_CERTIFICATE: "false",
    DOTNET_ADD_GLOBAL_TOOLS_TO_PATH: "0",
    MSBUILDDISABLENODEREUSE: "1",
    NUGET_XMLDOC_MODE: "skip",
  };
}

const BUILD_ARGS = ["build", "-nologo", "-v:q", "-clp:ErrorsOnly;NoSummary", "-nodeReuse:false", "-p:UseSharedCompilation=false"];

async function writeProject(dir: string, source: string): Promise<string> {
  const proj = join(dir, "proj");
  await mkdir(proj);
  const files: Record<string, string> = { "main.csproj": buildCsproj(await detectDotnetTfm()), "nuget.config": NUGET_CONFIG, "Program.cs": source, ...BARRIER_FILES };
  await Promise.all(Object.entries(files).map(([name, text]) => writeFile(join(proj, name), text, "utf8")));
  return proj;
}

/** The SDK resolver walks up from the cwd for global.json, so build from the project dir (it has its own barrier). */
async function build(dir: string, proj: string) {
  const config = `-p:RestoreConfigFile=${join(proj, "nuget.config")}`;
  const args = [...BUILD_ARGS, config, join(proj, "main.csproj"), "-o", join(dir, "out")];
  const proc = await spawnLimited("dotnet", args, { cwd: proj, timeoutMs: DOTNET_BUILD_TIMEOUT_MS, env: buildEnv(dir) });
  const failed = !proc.missingTool && !proc.timedOut && proc.exitCode !== 0;
  const text = parseBuildErrors(proc.stdout, dir) || proc.stdout.split(dir).join("").trim();
  return normalizeProc({ ...proc, stdout: "", stderr: failed ? text || proc.stderr : proc.stderr }, "dotnet", DOTNET_BUILD_TIMEOUT_MS);
}

async function buildAndRun(dir: string, source: string, startedAt: number): Promise<RunResult> {
  const proj = await writeProject(dir, source);
  const built = await build(dir, proj);
  if (built.exitCode !== 0) return toRunResult(built, source, startedAt);
  const run = await spawnLimited("dotnet", [join(dir, "out", "main.dll")], { cwd: dir, timeoutMs: RUN_TIMEOUT_MS });
  const ran = normalizeProc(run, "dotnet", RUN_TIMEOUT_MS);
  const stderr = [built.stderr, ran.stderr].filter(Boolean).join("\n").split(dir).join("");
  return toRunResult({ ...ran, stderr }, source, startedAt);
}

/** Runner that rebuilds cells 1..N as a top-level-statements C# program on every run. */
export const csharpRunner: LanguageRunner = {
  language: "csharp",
  async run({ cellsUpToN }) {
    const startedAt = Date.now();
    return runPlanned(cellsUpToN, buildCSharpBuilt, (source) => withTempDir((dir) => buildAndRun(dir, source, startedAt)));
  },
};
