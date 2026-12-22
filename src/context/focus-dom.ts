import type { FocusTarget } from "./shortcut-handlers";

/**
 * Focuses a cell's wrapper or editor right now when it exists in the DOM.
 * A rendered Markdown cell is switched to edit mode by clicking its Edit button (focus then follows on mount).
 * @param id - Cell id.
 * @param target - "cell" focuses the card (command mode); "editor" focuses its editor (CodeMirror content or textarea).
 * @returns True when focus moved immediately.
 */
export function focusCellNow(id: string, target: FocusTarget): boolean {
  const card = Array.from(document.querySelectorAll<HTMLElement>("[data-cell-id]")).find((el) => el.dataset.cellId === id);
  if (!card) return false;
  if (target === "cell") return (card.focus(), true);
  const area = card.querySelector<HTMLElement>("textarea, .cm-content");
  if (area) return (area.focus(), true);
  card.querySelector<HTMLElement>("[data-cell-edit]")?.click();
  return false;
}
