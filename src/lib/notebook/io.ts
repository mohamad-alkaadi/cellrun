import { validateNotebook, type NotebookResult } from "./schema";
import type { Notebook } from "./types";

/** Maximum accepted notebook file size in bytes. */
export const MAX_NOTEBOOK_BYTES = 2_000_000;

/**
 * Serializes a notebook to pretty JSON.
 * @param notebook - Notebook to save.
 * @returns JSON text.
 */
export function serializeNotebook(notebook: Notebook): string {
  return JSON.stringify(notebook, null, 2);
}

/**
 * Parses and validates notebook file text.
 * @param text - Raw file contents.
 * @returns A typed notebook, or a user-safe error message.
 */
export function parseNotebookText(text: string): NotebookResult {
  if (text.length > MAX_NOTEBOOK_BYTES) return { ok: false, error: "Notebook file is too large." };
  try {
    return validateNotebook(JSON.parse(text));
  } catch {
    return { ok: false, error: "File is not valid JSON." };
  }
}

/**
 * Reads a user-picked file as text, enforcing the size cap first.
 * @param file - File chosen via an input element.
 * @returns File text.
 * @throws Error when the file is too large.
 */
export async function readNotebookFile(file: File): Promise<string> {
  if (file.size > MAX_NOTEBOOK_BYTES) throw new Error("Notebook file is too large.");
  return file.text();
}

/**
 * Triggers a browser download of the notebook JSON.
 * @param notebook - Notebook to save.
 * @param name - File name without extension.
 */
export function downloadNotebook(notebook: Notebook, name = "notebook"): void {
  const blob = new Blob([serializeNotebook(notebook)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name}.json`;
  link.click();
  URL.revokeObjectURL(url);
}
