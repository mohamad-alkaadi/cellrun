import { MAX_CELLS, MAX_CELL_CHARS } from "../api/limits";
import { isLanguage } from "../runners/types";
import type { Cell, Notebook } from "./types";

/** Validation outcome for an imported notebook. */
export type NotebookResult = { ok: true; value: Notebook } | { ok: false; error: string };

const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

function hasOnlyKeys(obj: Record<string, unknown>, keys: string[]): boolean {
  const own = Object.keys(obj);
  return own.length === keys.length && keys.every((k) => own.includes(k));
}

function parseCell(raw: unknown): Cell | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const c = raw as Record<string, unknown>;
  if (!hasOnlyKeys(c, ["id", "type", "source"])) return null;
  if (typeof c.id !== "string" || !ID_RE.test(c.id)) return null;
  if (c.type !== "code" && c.type !== "markdown") return null;
  if (typeof c.source !== "string" || c.source.length > MAX_CELL_CHARS) return null;
  return { id: c.id, type: c.type, source: c.source };
}

function parseCells(raw: unknown): Cell[] | null {
  if (!Array.isArray(raw) || raw.length > MAX_CELLS) return null;
  const cells = raw.map(parseCell);
  if (cells.some((c) => c === null)) return null;
  const valid = cells as Cell[];
  return new Set(valid.map((c) => c.id)).size === valid.length ? valid : null;
}

/**
 * Strictly validates an untrusted notebook document.
 * @param data - Parsed JSON value.
 * @returns A typed notebook, or a user-safe error message.
 */
export function validateNotebook(data: unknown): NotebookResult {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return { ok: false, error: "Notebook must be a JSON object." };
  }
  const nb = data as Record<string, unknown>;
  if (!hasOnlyKeys(nb, ["version", "language", "cells"])) return { ok: false, error: "Unexpected notebook fields." };
  if (nb.version !== 1) return { ok: false, error: "Unsupported notebook version." };
  if (!isLanguage(nb.language)) return { ok: false, error: "Unsupported notebook language." };
  const cells = parseCells(nb.cells);
  if (!cells) return { ok: false, error: "Notebook cells are invalid." };
  return { ok: true, value: { version: 1, language: nb.language, cells } };
}
