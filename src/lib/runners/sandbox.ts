import { spawn, type ChildProcess } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { killProcessTree, platformEnv } from "./platform";

/** Maximum bytes kept per output stream. */
export const MAX_OUTPUT_BYTES = 1_000_000;

/** Result of one bounded child process. */
export interface ProcResult {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  timedOut: boolean;
  missingTool: boolean;
}

interface SpawnOptions {
  cwd: string;
  timeoutMs: number;
  /** Extra environment variables layered over the minimal base env. */
  env?: Record<string, string>;
}

/**
 * Runs a callback inside a fresh temp directory that is always removed.
 * @param fn - Callback receiving the directory path.
 * @returns The callback's result.
 */
export async function withTempDir<T>(fn: (dir: string) => Promise<T>): Promise<T> {
  const dir = await mkdtemp(join(tmpdir(), "cellrun-"));
  try {
    return await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
}

function buildEnv(dir: string, extra: Record<string, string> = {}): NodeJS.ProcessEnv {
  const path = process.env.PATH ?? (process.platform === "win32" ? "" : "/usr/bin:/bin");
  const base = { NODE_ENV: process.env.NODE_ENV, PATH: path, TMPDIR: dir, HOME: dir, LANG: "C.UTF-8" };
  return { ...base, ...platformEnv(dir), ...extra };
}

function makeCollector(onOverflow: () => void) {
  const chunks: Buffer[] = [];
  let size = 0;
  return {
    push(chunk: Buffer) {
      if (size >= MAX_OUTPUT_BYTES) return;
      chunks.push(chunk.subarray(0, MAX_OUTPUT_BYTES - size));
      size += chunk.length;
      if (size >= MAX_OUTPUT_BYTES) onOverflow();
    },
    text: () => Buffer.concat(chunks).toString("utf8") + (size >= MAX_OUTPUT_BYTES ? "\n[output truncated]" : ""),
  };
}

function startChild(command: string, args: string[], options: SpawnOptions): ChildProcess {
  const { cwd, env } = options;
  const detached = process.platform !== "win32";
  return spawn(command, args, { cwd, env: buildEnv(cwd, env), detached, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
}

/**
 * Spawns a program without a shell, enforcing a timeout and output cap.
 * @param command - Executable name (never a shell string).
 * @param args - Argument vector passed verbatim.
 * @param options - Working directory and timeout in milliseconds.
 * @returns Captured output and termination details.
 */
export function spawnLimited(command: string, args: string[], options: SpawnOptions): Promise<ProcResult> {
  return new Promise((resolve) => {
    const child = startChild(command, args, options);
    const kill = () => killProcessTree(child.pid);
    const out = makeCollector(kill);
    const err = makeCollector(kill);
    let timedOut = false;
    const timer = setTimeout(() => ((timedOut = true), kill()), options.timeoutMs);
    const done = (exitCode: number | null, missingTool: boolean) => {
      clearTimeout(timer);
      if (timedOut || process.platform !== "win32") kill();
      resolve({ stdout: out.text(), stderr: err.text(), exitCode, timedOut, missingTool });
    };
    child.stdout?.on("data", out.push);
    child.stderr?.on("data", err.push);
    child.on("error", () => done(null, true));
    child.on("close", (code) => done(code, false));
  });
}
