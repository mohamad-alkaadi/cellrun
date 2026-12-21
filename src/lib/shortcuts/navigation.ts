import type { Cell } from "../notebook/types";

/**
 * Finds the id of the neighbouring cell.
 * @param cells - Current cells.
 * @param id - Reference cell id; null/unknown selects the first (down) or last (up) cell.
 * @param direction - -1 for previous, 1 for next.
 * @returns Neighbour id, or null when there is none.
 */
export function neighborId(cells: Cell[], id: string | null, direction: -1 | 1): string | null {
  if (cells.length === 0) return null;
  const index = id === null ? -1 : cells.findIndex((c) => c.id === id);
  if (index === -1) return (direction === 1 ? cells[0] : cells[cells.length - 1]).id;
  return cells[index + direction]?.id ?? null;
}
