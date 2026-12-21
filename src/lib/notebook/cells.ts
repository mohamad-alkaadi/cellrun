import type { Cell, CellType } from "./types";

/**
 * Creates an empty cell with a fresh id.
 * @param type - Cell type.
 * @returns A new cell.
 */
export function createCell(type: CellType): Cell {
  return { id: crypto.randomUUID(), type, source: "" };
}

/** Fixed id of the first cell so server render and hydration agree (random ids break `data-cell-id`). */
export const INITIAL_CELL_ID = "cell-initial";

/**
 * Creates the deterministic empty code cell a notebook starts with.
 * @returns A new cell with a stable id.
 */
export function createInitialCell(): Cell {
  return { id: INITIAL_CELL_ID, type: "code", source: "" };
}

/**
 * Finds the index to insert after; unknown or missing ids mean "append at the end".
 * @param cells - Current cells.
 * @param afterId - Optional reference cell id.
 * @returns Index of the reference cell, or the last index.
 */
export function insertionIndex(cells: Cell[], afterId?: string): number {
  const index = afterId ? cells.findIndex((c) => c.id === afterId) : -1;
  return index === -1 ? cells.length - 1 : index;
}

/**
 * Inserts a cell after the given index (or at the end).
 * @param cells - Current cells.
 * @param cell - Cell to insert.
 * @param afterIndex - Index to insert after; omit to append.
 * @returns A new array.
 */
export function insertCell(cells: Cell[], cell: Cell, afterIndex: number = cells.length - 1): Cell[] {
  return [...cells.slice(0, afterIndex + 1), cell, ...cells.slice(afterIndex + 1)];
}

/**
 * Replaces the source of one cell.
 * @param cells - Current cells.
 * @param id - Target cell id.
 * @param source - New source text.
 * @returns A new array.
 */
export function updateCellSource(cells: Cell[], id: string, source: string): Cell[] {
  return cells.map((cell) => (cell.id === id ? { ...cell, source } : cell));
}

/**
 * Removes a cell by id.
 * @param cells - Current cells.
 * @param id - Target cell id.
 * @returns A new array.
 */
export function removeCell(cells: Cell[], id: string): Cell[] {
  return cells.filter((cell) => cell.id !== id);
}

/**
 * Moves a cell one position up or down; out-of-range moves are no-ops.
 * @param cells - Current cells.
 * @param id - Target cell id.
 * @param direction - -1 for up, 1 for down.
 * @returns A new array.
 */
export function moveCell(cells: Cell[], id: string, direction: -1 | 1): Cell[] {
  const from = cells.findIndex((cell) => cell.id === id);
  const to = from + direction;
  if (from === -1 || to < 0 || to >= cells.length) return cells;
  const next = [...cells];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

/**
 * Collects the sources of code cells from the first one through `id`.
 * @param cells - Current cells.
 * @param id - Last cell to include.
 * @returns Code sources in order (empty when id is unknown).
 */
export function codeSourcesUpTo(cells: Cell[], id: string): string[] {
  const end = cells.findIndex((cell) => cell.id === id);
  if (end === -1) return [];
  return cells.slice(0, end + 1).filter((c) => c.type === "code").map((c) => c.source);
}

/**
 * Changes the type of one cell, keeping its id and source.
 * @param cells - Current cells.
 * @param id - Target cell id.
 * @param type - New cell type.
 * @returns A new array.
 */
export function changeCellType(cells: Cell[], id: string, type: CellType): Cell[] {
  return cells.map((cell) => (cell.id === id ? { ...cell, type } : cell));
}

/**
 * Inserts a cell directly above the cell with the given id (appends when the id is unknown).
 * @param cells - Current cells.
 * @param cell - Cell to insert.
 * @param beforeId - Id of the cell to insert above.
 * @returns A new array.
 */
export function insertCellAbove(cells: Cell[], cell: Cell, beforeId: string): Cell[] {
  const index = cells.findIndex((c) => c.id === beforeId);
  return insertCell(cells, cell, index === -1 ? cells.length - 1 : index - 1);
}
