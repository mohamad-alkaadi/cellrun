import type { CellOutput } from "./types";

/** Execution state of one cell, shown as its status rail colour. */
export type CellStatus = "idle" | "running" | "pass" | "fail";

/**
 * Derives the rail state of a cell.
 * @param output - The stored output of the cell, if it has run.
 * @param running - Whether this cell is executing right now.
 * @returns "running", "pass" (exit code 0), "fail" (error or non-zero exit) or "idle".
 */
export function cellStatus(output: CellOutput | undefined, running: boolean): CellStatus {
  if (running) return "running";
  if (!output) return "idle";
  if (output.error || !output.result) return "fail";
  return output.result.exitCode === 0 ? "pass" : "fail";
}
