import { validateNotebook } from "../notebook/schema";
import type { Notebook } from "../notebook/types";
import { isLanguage, type Language } from "../runners/types";
import type { ProjectMeta } from "../storage/types";
import { CLIENT_HEADER } from "./limits";

/** Failure from the projects API; conflicts carry the revision currently on disk. */
export class ProjectApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly revision?: number;
  readonly updatedAt?: string;

  /**
   * @param status - HTTP status.
   * @param data - Parsed error body (already path-free).
   */
  constructor(status: number, data: Record<string, unknown> | null) {
    super(typeof data?.error === "string" ? data.error : "Request failed.");
    this.status = status;
    this.code = typeof data?.code === "string" ? data.code : "io";
    this.revision = typeof data?.revision === "number" ? data.revision : undefined;
    this.updatedAt = typeof data?.updatedAt === "string" ? data.updatedAt : undefined;
  }
}

function isMeta(value: unknown): value is ProjectMeta {
  const v = value as Record<string, unknown> | null;
  return typeof v === "object" && v !== null && typeof v.id === "string" && typeof v.title === "string" &&
    isLanguage(v.language) && typeof v.revision === "number" && typeof v.updatedAt === "string" && typeof v.cellCount === "number";
}

async function call(method: string, url: string, body?: unknown): Promise<Record<string, unknown>> {
  const response = await fetch(url, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers: { "Content-Type": "application/json", [CLIENT_HEADER]: "1" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (!response.ok) throw new ProjectApiError(response.status, data);
  if (!data) throw new ProjectApiError(response.status, null);
  return data;
}

function metaOf(data: Record<string, unknown>): ProjectMeta {
  if (!isMeta(data.project)) throw new ProjectApiError(500, { error: "Unexpected response from the server." });
  return data.project;
}

/**
 * Creates an empty notebook in the workspace.
 * @param title - Notebook title.
 * @param language - Language of the first cell.
 * @returns The new notebook's metadata.
 */
export async function createEmptyProject(title: string, language: Language): Promise<ProjectMeta> {
  return metaOf(await call("POST", "/api/projects", { title, language }));
}

/**
 * Persists an existing notebook document as a new workspace notebook (import or copy).
 * @param title - Notebook title.
 * @param notebook - Notebook document.
 * @returns The new notebook's metadata.
 */
export async function importProject(title: string, notebook: Notebook): Promise<ProjectMeta> {
  return metaOf(await call("POST", "/api/projects", { title, notebook }));
}

/**
 * Loads a notebook and its metadata.
 * @param id - Notebook id.
 * @returns Metadata plus the validated notebook.
 */
export async function fetchProject(id: string): Promise<{ meta: ProjectMeta; notebook: Notebook }> {
  const data = await call("GET", `/api/projects/${encodeURIComponent(id)}`);
  const nb = validateNotebook(data.notebook);
  if (!nb.ok) throw new ProjectApiError(500, { error: "Unexpected response from the server." });
  return { meta: metaOf(data), notebook: nb.value };
}

/** Options of a save request. */
export interface SaveOptions {
  expectedRevision: number;
  overwrite?: boolean;
  title?: string;
}

/**
 * Saves a notebook (Ctrl+S / auto-save).
 * @param id - Notebook id.
 * @param notebook - Document to store.
 * @param options - Expected revision, optional overwrite flag and title.
 * @returns The new metadata.
 * @throws ProjectApiError with status 409 and the disk revision on a conflict.
 */
export async function saveProject(id: string, notebook: Notebook, options: SaveOptions): Promise<ProjectMeta> {
  return metaOf(await call("PUT", `/api/projects/${encodeURIComponent(id)}`, { ...options, notebook }));
}

/**
 * Renames a notebook.
 * @param id - Notebook id.
 * @param title - New title.
 * @param expectedRevision - Revision the caller last saw.
 * @returns The new metadata.
 */
export async function renameProject(id: string, title: string, expectedRevision: number): Promise<ProjectMeta> {
  return metaOf(await call("PATCH", `/api/projects/${encodeURIComponent(id)}`, { title, expectedRevision }));
}

/**
 * Deletes a notebook file.
 * @param id - Notebook id.
 */
export async function removeProject(id: string): Promise<void> {
  await call("DELETE", `/api/projects/${encodeURIComponent(id)}`);
}
