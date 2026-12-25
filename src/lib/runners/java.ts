import { writeFile } from "node:fs/promises";
import { COMPILE_TIMEOUT_MS, RUN_TIMEOUT_MS, normalizeProc, toRunResult } from "./finalize";
import { cleanJavaOutput } from "./java-output";
import { buildJavaBuilt } from "./java-source";
import { runPlanned } from "./markers";
import { spawnLimited, withTempDir, type ProcResult } from "./sandbox";
import { detectJdkVersion } from "./toolchain";
import type { LanguageRunner, RunResult } from "./types";

/** A cold `javac` takes a couple of seconds; stays under the route's 30s together with the 5s run. */
const JAVAC_TIMEOUT_MS = 20000;

/**
 * JVM flags: temp/home isolation, `UsePerfData` off (keeps hsperfdata out of the shared /tmp),
 * and a serial GC with C1-only JIT so a short-lived JVM does not saturate every core.
 */
function jvmFlags(dir: string): string[] {
  return ["-XX:-UsePerfData", "-XX:+UseSerialGC", "-XX:TieredStopAtLevel=1", `-Djava.io.tmpdir=${dir}`, `-Duser.home=${dir}`];
}

async function missingMessage(tool: "javac" | "java"): Promise<string> {
  const other = await detectJdkVersion(tool === "javac" ? "java" : "javac");
  if (tool === "javac" && other) return `javac is not installed or not on PATH (found java ${other.label}; a JDK is required, a JRE alone is not enough).`;
  return `${tool} is not installed or not on PATH.`;
}

async function compile(dir: string) {
  const flags = jvmFlags(dir).map((f) => `-J${f}`);
  const args = [...flags, "-proc:none", "-nowarn", "-encoding", "UTF-8", "-d", dir, "Main.java"];
  const proc = await spawnLimited("javac", args, { cwd: dir, timeoutMs: JAVAC_TIMEOUT_MS });
  if (proc.missingTool) return { stdout: "", stderr: await missingMessage("javac"), exitCode: 127 };
  const ok = !proc.timedOut && proc.exitCode === 0;
  return normalizeProc({ ...proc, stderr: ok ? "" : proc.stderr, stdout: "" }, "javac", JAVAC_TIMEOUT_MS);
}

async function execute(dir: string): Promise<ReturnType<typeof normalizeProc>> {
  const run: ProcResult = await spawnLimited("java", [...jvmFlags(dir), "-cp", dir, "Main"], { cwd: dir, timeoutMs: RUN_TIMEOUT_MS });
  if (run.missingTool) return { stdout: "", stderr: await missingMessage("java"), exitCode: 127 };
  return normalizeProc(run, "java", RUN_TIMEOUT_MS);
}

async function compileAndRun(dir: string, source: string, startedAt: number): Promise<RunResult> {
  await writeFile(`${dir}/Main.java`, source, "utf8");
  const built = await compile(dir);
  const clean = (r: { stdout: string; stderr: string; exitCode: number }) => ({ ...r, stderr: cleanJavaOutput(r.stderr, dir) });
  if (built.exitCode !== 0) return toRunResult(clean(built), source, startedAt);
  return toRunResult(clean(await execute(dir)), source, startedAt);
}

/** Runner that rebuilds cells 1..N as one `Main.java` (javac, then a separate `java` run) every time. */
export const javaRunner: LanguageRunner = {
  language: "java",
  async run({ cellsUpToN }) {
    const startedAt = Date.now();
    return runPlanned(cellsUpToN, buildJavaBuilt, (source) => withTempDir((dir) => compileAndRun(dir, source, startedAt)));
  },
};
