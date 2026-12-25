import { codeSourcesUpTo } from "../notebook/cells";
import type { Cell, CellOutput } from "../notebook/types";
import type { Language } from "../runners/types";
import { executeCells } from "./client";
import { routeOutputs } from "./route-output";

/**
 * Runs the code cells up to the last target once and routes each cell's own stdout to its output box.
 * @param language - Selected language.
 * @param cells - All notebook cells.
 * @param targets - Cells to update, in notebook order (a single id for a plain Run).
 * @returns Output per target id; never throws.
 */
export async function runCellsByIds(language: Language, cells: Cell[], targets: string[]): Promise<Record<string, CellOutput>> {
  const last = targets[targets.length - 1];
  const sources = codeSourcesUpTo(cells, last);
  if (sources.length === 0) return { [last]: { error: "Nothing to run." } };
  try {
    return routeOutputs(await executeCells(language, sources), cells, targets);
  } catch (error) {
    return { [last]: { error: error instanceof Error ? error.message : "Request failed." } };
  }
}

/**
 * Runs cells 1..N (code only) up to the target cell and returns the target's own output.
 * @param language - Selected language.
 * @param cells - All notebook cells.
 * @param id - Id of the target cell.
 * @returns Output for the target cell; never throws.
 */
export async function runCellById(language: Language, cells: Cell[], id: string): Promise<CellOutput> {
  return (await runCellsByIds(language, cells, [id]))[id];
}

/**
 * Tells whether a cell output represents a successful run.
 * @param output - Output from runCellById.
 * @returns True when there was no error and exit code is 0.
 */
export function isSuccess(output: CellOutput): boolean {
  return !output.error && output.result?.exitCode === 0;
}
