import { isLanguage, type RunRequest } from "../runners/types";
import { MAX_CELLS, MAX_CELL_CHARS, MAX_TOTAL_CHARS } from "./limits";

/** Validation outcome for an execute payload. */
export type ParseResult = { ok: true; value: RunRequest } | { ok: false; error: string };

function validateCells(cells: unknown): string | null {
  if (!Array.isArray(cells) || cells.length === 0) return "cellsUpToN must be a non-empty array.";
  if (cells.length > MAX_CELLS) return `At most ${MAX_CELLS} cells are allowed.`;
  if (!cells.every((c) => typeof c === "string")) return "Every cell must be a string.";
  const sizes = (cells as string[]).map((c) => c.length);
  if (sizes.some((n) => n > MAX_CELL_CHARS)) return `A cell exceeds ${MAX_CELL_CHARS} characters.`;
  if (sizes.reduce((a, b) => a + b, 0) > MAX_TOTAL_CHARS) return "Total source is too large.";
  return null;
}

/**
 * Validates an untrusted execute payload against the allowlist and size limits.
 * @param body - Parsed JSON body.
 * @returns A typed request, or a user-safe error message.
 */
export function parseExecuteRequest(body: unknown): ParseResult {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, error: "Body must be a JSON object." };
  }
  const { language, cellsUpToN, ...extra } = body as Record<string, unknown>;
  if (Object.keys(extra).length > 0) return { ok: false, error: "Unknown fields are not allowed." };
  if (!isLanguage(language)) return { ok: false, error: "Unsupported language." };
  const problem = validateCells(cellsUpToN);
  if (problem) return { ok: false, error: problem };
  return { ok: true, value: { language, cellsUpToN: cellsUpToN as string[] } };
}
