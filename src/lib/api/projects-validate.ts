import { validateNotebook } from "../notebook/schema";
import type { Notebook } from "../notebook/types";
import { isLanguage } from "../runners/types";
import { emptyNotebook } from "../storage/store";

/** Validation outcome for a projects API payload. */
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });

function asObject(body: unknown, allowed: string[]): Record<string, unknown> | string {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return "Body must be a JSON object.";
  const bad = Object.keys(body).some((k) => !allowed.includes(k));
  return bad ? "Unknown fields are not allowed." : (body as Record<string, unknown>);
}

function titleOf(raw: unknown): string | null {
  return typeof raw === "string" && raw.trim().length > 0 && raw.trim().length <= 100 ? raw : null;
}

/** Create / import payload. */
export interface CreateInput {
  title: string;
  notebook: Notebook;
}

/**
 * Validates POST /api/projects: either `{ title, language }` (new empty notebook) or `{ title, notebook }` (import).
 * Imports accept the current and legacy (Phases 1–7) export format through the strict notebook validator.
 * @param body - Parsed JSON.
 * @returns A typed input or a user-safe error.
 */
export function parseCreateBody(body: unknown): Parsed<CreateInput> {
  const obj = asObject(body, ["title", "language", "notebook"]);
  if (typeof obj === "string") return fail(obj);
  const title = titleOf(obj.title);
  if (!title) return fail("Title must be 1–100 characters.");
  if ("notebook" in obj === "language" in obj) return fail("Send either language or notebook.");
  if ("language" in obj) {
    return isLanguage(obj.language) ? { ok: true, value: { title, notebook: emptyNotebook(obj.language) } } : fail("Unsupported language.");
  }
  const nb = validateNotebook(obj.notebook);
  return nb.ok ? { ok: true, value: { title, notebook: nb.value } } : fail(nb.error);
}

/** Save payload. */
export interface SaveInput {
  notebook: Notebook;
  expectedRevision: number;
  overwrite: boolean;
  title?: string;
}

function revisionOf(raw: unknown): number | null {
  return typeof raw === "number" && Number.isSafeInteger(raw) && raw >= 1 ? raw : null;
}

/**
 * Validates PUT /api/projects/[id]: `{ expectedRevision, overwrite?, title?, notebook }`.
 * @param body - Parsed JSON.
 * @returns A typed input or a user-safe error.
 */
export function parseSaveBody(body: unknown): Parsed<SaveInput> {
  const obj = asObject(body, ["expectedRevision", "overwrite", "title", "notebook"]);
  if (typeof obj === "string") return fail(obj);
  const expectedRevision = revisionOf(obj.expectedRevision);
  if (expectedRevision === null) return fail("expectedRevision must be a positive integer.");
  if (obj.overwrite !== undefined && typeof obj.overwrite !== "boolean") return fail("overwrite must be a boolean.");
  if (obj.title !== undefined && !titleOf(obj.title)) return fail("Title must be 1–100 characters.");
  const nb = validateNotebook(obj.notebook);
  if (!nb.ok) return fail(nb.error);
  return { ok: true, value: { notebook: nb.value, expectedRevision, overwrite: obj.overwrite === true, title: obj.title as string | undefined } };
}

/** Rename payload. */
export interface RenameInput {
  title: string;
  expectedRevision: number;
  overwrite: boolean;
}

/**
 * Validates PATCH /api/projects/[id]: `{ title, expectedRevision, overwrite? }`.
 * @param body - Parsed JSON.
 * @returns A typed input or a user-safe error.
 */
export function parseRenameBody(body: unknown): Parsed<RenameInput> {
  const obj = asObject(body, ["title", "expectedRevision", "overwrite"]);
  if (typeof obj === "string") return fail(obj);
  const title = titleOf(obj.title);
  const expectedRevision = revisionOf(obj.expectedRevision);
  if (!title) return fail("Title must be 1–100 characters.");
  if (expectedRevision === null) return fail("expectedRevision must be a positive integer.");
  if (obj.overwrite !== undefined && typeof obj.overwrite !== "boolean") return fail("overwrite must be a boolean.");
  return { ok: true, value: { title, expectedRevision, overwrite: obj.overwrite === true } };
}
