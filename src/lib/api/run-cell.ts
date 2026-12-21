import { codeSourcesUpTo } from "../notebook/cells";
import type { Cell, CellOutput } from "../notebook/types";
import type { Language } from "../runners/types";
import { executeCells } from "./client";

/**
 * Runs cells 1..N (code only) up to the target cell and captures any error.
 * @param language - Selected language.
 * @param cells - All notebook cells.
 * @param id - Id of the target cell.
 * @returns Output for the target cell; never throws.
 */
export async function runCellById(language: Language, cells: Cell[], id: string): Promise<CellOutput> {
  const sources = codeSourcesUpTo(cells, id);
  if (sources.length === 0) return { error: "Nothing to run." };
  try {
    return { result: await executeCells(language, sources) };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Request failed." };
  }
}

/**
 * Tells whether a cell output represents a successful run.
 * @param output - Output from runCellById.
 * @returns True when there was no error and exit code is 0.
 */
export function isSuccess(output: CellOutput): boolean {
  return !output.error && output.result?.exitCode === 0;
}
