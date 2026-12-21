import { lstat, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { COMPILE_TIMEOUT_MS, RUN_TIMEOUT_MS, normalizeProc, toRunResult } from "./finalize";
import { buildGoSource } from "./go-source";
import { spawnLimited, withTempDir } from "./sandbox";
import { detectGoDirective } from "./toolchain";
import type { LanguageRunner, RunResult } from "./types";

/** go.mod pinned to the installed toolchain; without a directive Go assumes 1.16, which still builds. */
function goMod(directive: string | undefined): string {
  return directive ? `module cellrun\n\ngo ${directive}\n` : "module cellrun\n";
}

const CACHE_NAME = `cellrun-gocache${process.getuid?.() ?? ""}`;

async function isSafeCacheDir(path: string): Promise<boolean> {
  const info = await lstat(path);
  const uid = process.getuid?.();
  return info.isDirectory() && (uid === undefined || info.uid === uid) && (info.mode & 0o077) === 0;
}

/**
 * Shared build cache (a cold Go cache needs ~5s to compile the standard library).
 * Only used for the build step. It must be a real directory owned by us with mode 0700,
 * otherwise (pre-created or symlinked by someone else in a shared tmp) we fall back to a per-run cache.
 */
async function ensureCacheDir(fallback: string): Promise<string> {
  const cache = join(tmpdir(), CACHE_NAME);
  try {
    await mkdir(cache, { mode: 0o700 });
  } catch {
    /* already exists: validated below */
  }
  try {
    return (await isSafeCacheDir(cache)) ? cache : fallback;
  } catch {
    return fallback;
  }
}

function goEnv(dir: string, cache: string): Record<string, string> {
  return {
    HOME: dir,
    TMPDIR: dir,
    GOCACHE: cache,
    GOPATH: join(dir, "gopath"),
    GOENV: "off",
    GOTELEMETRYDIR: join(dir, "telemetry"),
    GOTOOLCHAIN: "local",
    GOPROXY: "off",
    GOFLAGS: "-mod=readonly",
    CGO_ENABLED: "0",
  };
}

async function buildAndRun(dir: string, source: string, startedAt: number): Promise<RunResult> {
  // Go ignores go.mod files that sit directly in the system temp root, so use a subdirectory.
  const mod = join(dir, "mod");
  await mkdir(mod);
  await writeFile(join(mod, "main.go"), source, "utf8");
  await writeFile(join(mod, "go.mod"), goMod(await detectGoDirective()), "utf8");
  const env = goEnv(dir, await ensureCacheDir(join(dir, "gocache")));
  const compile = await spawnLimited("go", ["build", "-o", "../main.out", "."], { cwd: mod, timeoutMs: COMPILE_TIMEOUT_MS, env });
  const built = normalizeProc(compile, "go", COMPILE_TIMEOUT_MS);
  if (built.exitCode !== 0) return toRunResult(built, source, startedAt);
  const run = await spawnLimited(join(dir, "main.out"), [], { cwd: dir, timeoutMs: RUN_TIMEOUT_MS });
  const ran = normalizeProc(run, "main.out", RUN_TIMEOUT_MS);
  return toRunResult({ ...ran, stderr: [built.stderr, ran.stderr].filter(Boolean).join("\n") }, source, startedAt);
}

/** Runner that rebuilds cells 1..N with the Go toolchain on every run. */
export const goRunner: LanguageRunner = {
  language: "go",
  async run({ cellsUpToN }) {
    const startedAt = Date.now();
    const source = buildGoSource(cellsUpToN);
    return withTempDir((dir) => buildAndRun(dir, source, startedAt));
  },
};
