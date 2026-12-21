import type { Cell } from "../notebook/types";

/** Which code cells a multi-run covers relative to a focused cell. */
export type RunScope = "all" | "before" | "after";

/**
 * Lists the code-cell ids to run for a scope.
 * @param cells - Current cells.
 * @param id - Focused cell id (ignored for "all").
 * @param scope - "before" is strictly before the cell; "after" includes the cell itself.
 * @returns Code cell ids in notebook order (empty for an unknown id).
 */
export function codeIdsInScope(cells: Cell[], id: string | null, scope: RunScope): string[] {
  const index = cells.findIndex((c) => c.id === id);
  if (scope !== "all" && index === -1) return [];
  const inScope = cells.filter((_, i) => scope === "all" || (scope === "before" ? i < index : i >= index));
  return inScope.filter((c) => c.type === "code").map((c) => c.id);
}
