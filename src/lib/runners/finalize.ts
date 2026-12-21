import type { ProcResult } from "./sandbox";
import type { RunResult } from "./types";

/** Default execution timeout for running user code. */
export const RUN_TIMEOUT_MS = 5000;
/** Compilation gets a longer budget than execution. */
export const COMPILE_TIMEOUT_MS = 15000;

/**
 * Converts a process result into the exit code/stderr users see.
 * @param proc - Raw process result.
 * @param tool - Tool name for the missing-tool message.
 * @param timeoutMs - Timeout that applied to the process.
 * @returns Normalized stdout, stderr and numeric exit code.
 */
export function normalizeProc(proc: ProcResult, tool: string, timeoutMs: number) {
  if (proc.missingTool) {
    return { stdout: "", stderr: `${tool} is not installed or not on PATH.`, exitCode: 127 };
  }
  if (proc.timedOut) {
    const note = `Execution timed out after ${timeoutMs}ms.`;
    return { stdout: proc.stdout, stderr: `${proc.stderr}\n${note}`.trim(), exitCode: 124 };
  }
  return { stdout: proc.stdout, stderr: proc.stderr, exitCode: proc.exitCode ?? 1 };
}

/**
 * Builds a RunResult from normalized output.
 * @param base - Normalized process output.
 * @param generatedSource - Source that was executed.
 * @param startedAt - Date.now() timestamp when the run began.
 * @returns Complete runner result.
 */
export function toRunResult(
  base: { stdout: string; stderr: string; exitCode: number },
  generatedSource: string,
  startedAt: number,
): RunResult {
  return { ...base, generatedSource, executionTimeMs: Date.now() - startedAt };
}
