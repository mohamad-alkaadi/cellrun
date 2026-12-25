import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { buildCBuilt } from "./c-source";
import { COMPILE_TIMEOUT_MS, RUN_TIMEOUT_MS, normalizeProc, toRunResult } from "./finalize";
import { runPlanned } from "./markers";
import { outputName } from "./platform";
import { spawnLimited, withTempDir } from "./sandbox";
import type { LanguageRunner, RunResult } from "./types";

async function compileAndRun(dir: string, source: string, startedAt: number): Promise<RunResult> {
  await writeFile(join(dir, "main.c"), source, "utf8");
  const compile = await spawnLimited("gcc", ["main.c", "-o", outputName(), "-lm"], {
    cwd: dir,
    timeoutMs: COMPILE_TIMEOUT_MS,
  });
  const built = normalizeProc(compile, "gcc", COMPILE_TIMEOUT_MS);
  if (built.exitCode !== 0) return toRunResult(built, source, startedAt);
  const run = await spawnLimited(join(dir, outputName()), [], { cwd: dir, timeoutMs: RUN_TIMEOUT_MS });
  const ran = normalizeProc(run, outputName(), RUN_TIMEOUT_MS);
  return toRunResult({ ...ran, stderr: [built.stderr, ran.stderr].filter(Boolean).join("\n") }, source, startedAt);
}

/** Runner that rebuilds cells 1..N with gcc on every run. */
export const cRunner: LanguageRunner = {
  language: "c",
  async run({ cellsUpToN }) {
    const startedAt = Date.now();
    return runPlanned(cellsUpToN, buildCBuilt, (source) => withTempDir((dir) => compileAndRun(dir, source, startedAt)));
  },
};
