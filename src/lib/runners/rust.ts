import { writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { COMPILE_TIMEOUT_MS, RUN_TIMEOUT_MS, normalizeProc, toRunResult } from "./finalize";
import { runPlanned } from "./markers";
import { buildRustBuilt } from "./rust-source";
import { outputName } from "./platform";
import { spawnLimited, withTempDir } from "./sandbox";
import { detectRustEdition } from "./toolchain";
import type { LanguageRunner, RunResult } from "./types";

const rustcBaseArgs = () => ["-A", "warnings", "-C", "debuginfo=0", "-o", outputName(), "main.rs"];

/** rustc defaults to edition 2015, so pass the newest edition the installed compiler knows. */
function rustcArgs(edition: string | undefined): string[] {
  return edition ? ["--edition", edition, ...rustcBaseArgs()] : rustcBaseArgs();
}

/** rustup-managed toolchains live under the real home; HOME itself is isolated per run. */
function rustcEnv(): Record<string, string> {
  return {
    RUSTUP_HOME: process.env.RUSTUP_HOME ?? join(homedir(), ".rustup"),
    CARGO_HOME: process.env.CARGO_HOME ?? join(homedir(), ".cargo"),
  };
}

async function compileAndRun(dir: string, source: string, startedAt: number): Promise<RunResult> {
  await writeFile(join(dir, "main.rs"), source, "utf8");
  const edition = await detectRustEdition(rustcEnv());
  const compile = await spawnLimited("rustc", rustcArgs(edition), { cwd: dir, timeoutMs: COMPILE_TIMEOUT_MS, env: rustcEnv() });
  const built = normalizeProc(compile, "rustc", COMPILE_TIMEOUT_MS);
  if (built.exitCode !== 0) return toRunResult(built, source, startedAt);
  const run = await spawnLimited(join(dir, outputName()), [], { cwd: dir, timeoutMs: RUN_TIMEOUT_MS });
  const ran = normalizeProc(run, outputName(), RUN_TIMEOUT_MS);
  return toRunResult({ ...ran, stderr: [built.stderr, ran.stderr].filter(Boolean).join("\n") }, source, startedAt);
}

/** Runner that rebuilds cells 1..N with `rustc` (no Cargo) on every run. */
export const rustRunner: LanguageRunner = {
  language: "rust",
  async run({ cellsUpToN }) {
    const startedAt = Date.now();
    return runPlanned(cellsUpToN, buildRustBuilt, (source) => withTempDir((dir) => compileAndRun(dir, source, startedAt)));
  },
};
