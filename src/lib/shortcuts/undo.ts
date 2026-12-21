import { insertCell } from "../notebook/cells";
import type { Cell } from "../notebook/types";

/** A deleted cell remembered together with its former index. */
export interface DeletedCell {
  cell: Cell;
  index: number;
}

/** Maximum number of deletions that can be undone. */
export const MAX_UNDO = 20;

/**
 * Pushes a deleted cell onto the undo stack, dropping the oldest beyond the cap.
 * @param stack - Current stack (oldest first).
 * @param entry - Deleted cell and index.
 * @returns A new stack.
 */
export function pushDeleted(stack: DeletedCell[], entry: DeletedCell): DeletedCell[] {
  return [...stack, entry].slice(-MAX_UNDO);
}

/**
 * Pops the most recent deletion.
 * @param stack - Current stack.
 * @returns The remaining stack and the popped entry (null when empty).
 */
export function popDeleted(stack: DeletedCell[]): { stack: DeletedCell[]; entry: DeletedCell | null } {
  if (stack.length === 0) return { stack, entry: null };
  return { stack: stack.slice(0, -1), entry: stack[stack.length - 1] };
}

/**
 * Re-inserts a deleted cell at its previous index (clamped to the list length).
 * @param cells - Current cells.
 * @param entry - Entry from the undo stack.
 * @returns A new array.
 */
export function restoreDeleted(cells: Cell[], entry: DeletedCell): Cell[] {
  return insertCell(cells, entry.cell, Math.min(entry.index, cells.length) - 1);
}
