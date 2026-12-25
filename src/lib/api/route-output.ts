import type { Cell, CellOutput } from "../notebook/types";
import type { RunResult } from "../runners/types";

/**
 * Ids of the code cells from the first one through `lastId`, i.e. the cells a run covers, in the order
 * the runner received them (so `result.cellOutputs[i]` belongs to `ids[i]`).
 * @param cells - Current cells.
 * @param lastId - Last cell of the run.
 * @returns Code cell ids.
 */
export function codeIdsThrough(cells: Cell[], lastId: string): string[] {
  const end = cells.findIndex((c) => c.id === lastId);
  return end === -1 ? [] : cells.slice(0, end + 1).filter((c) => c.type === "code").map((c) => c.id);
}

function stoppedNote(result: RunResult, cells: Cell[], stoppedId: string): string {
  const position = cells.findIndex((c) => c.id === stoppedId) + 1;
  return `Not run: execution stopped in cell ${position} (exit code ${result.exitCode}).`;
}

/**
 * Gives one cell its own slice of a combined run. Earlier cells that finished normally show only their
 * output; the cell where the program stopped keeps stderr and the exit code; later cells show a note.
 * @param result - Combined result of the run.
 * @param index - Index of the cell among the code cells of the run.
 * @param ids - Code cell ids of the run.
 * @param cells - All notebook cells (for cell numbers in notes).
 * @returns The output to store for that cell.
 */
function outputFor(result: RunResult, index: number, ids: string[], cells: Cell[]): CellOutput {
  const slice = result.cellOutputs?.[index] ?? "";
  const stop = result.stoppedAt;
  if (stop !== undefined && index > stop) {
    return { result: { ...result, stdout: "" }, note: stoppedNote(result, cells, ids[stop]) };
  }
  const finishesRun = index === ids.length - 1 || index === stop;
  return { result: finishesRun ? { ...result, stdout: slice } : { ...result, stdout: slice, stderr: "", exitCode: 0 } };
}

/**
 * Splits one combined run into the output of each requested cell, so no cell repeats stdout printed above it.
 * Without per-cell data (compile error, crash before the first cell) the whole result goes to the last target.
 * @param result - Result of running code cells 1..N once.
 * @param cells - All notebook cells.
 * @param targets - Cells whose output box should be updated, in notebook order.
 * @returns Output per target cell id.
 */
export function routeOutputs(result: RunResult, cells: Cell[], targets: string[]): Record<string, CellOutput> {
  const last = targets[targets.length - 1];
  if (!result.cellOutputs) return { [last]: { result } };
  const ids = codeIdsThrough(cells, last);
  return Object.fromEntries(targets.map((id) => [id, outputFor(result, ids.indexOf(id), ids, cells)]));
}
