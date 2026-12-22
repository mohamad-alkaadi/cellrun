import { MAX_NOTEBOOK_BYTES } from "../notebook/io";
import { validateNotebook } from "../notebook/schema";
import type { Notebook } from "../notebook/types";
import { StorageError } from "./errors";
import { idFromFileName } from "./ids";
import type { ProjectMeta, ProjectRecord } from "./types";

/** Largest project file accepted or written (notebook cap plus the metadata envelope). */
export const MAX_PROJECT_FILE_BYTES = MAX_NOTEBOOK_BYTES + 65_536;
/** Longest notebook title in characters. */
export const MAX_TITLE_CHARS = 100;
const FORMAT = "cellrun-project";
const KEYS = ["format", "id", "title", "revision", "updatedAt", "notebook"];
// eslint-disable-next-line no-control-regex
const CONTROL_RE = /[\u0000-\u001f\u007f]/;

/**
 * Validates and trims a notebook title; any printable characters are fine because titles live only inside the JSON.
 * @param raw - Untrusted value.
 * @returns The trimmed title, or null when it is empty, too long or contains control characters.
 */
export function normalizeTitle(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const title = raw.trim();
  if (title.length === 0 || title.length > MAX_TITLE_CHARS || CONTROL_RE.test(title)) return null;
  return title;
}

/**
 * Builds the metadata for a notebook.
 * @param id - Notebook id.
 * @param title - Valid title.
 * @param revision - Revision number.
 * @param updatedAt - ISO timestamp.
 * @param notebook - Notebook document.
 * @returns The list-friendly metadata.
 */
export function makeMeta(id: string, title: string, revision: number, updatedAt: string, notebook: Notebook): ProjectMeta {
  return { id, title, language: notebook.language, cellCount: notebook.cells.length, revision, updatedAt };
}

/**
 * Serializes a project file and enforces the size cap so every saved file can be loaded again.
 * @param record - Project to write.
 * @returns JSON text.
 * @throws StorageError `too_large` when the text exceeds the cap.
 */
export function serializeRecord(record: ProjectRecord): string {
  const { meta, notebook } = record;
  const text = JSON.stringify({ format: FORMAT, id: meta.id, title: meta.title, revision: meta.revision, updatedAt: meta.updatedAt, notebook }, null, 2);
  if (Buffer.byteLength(text) > MAX_PROJECT_FILE_BYTES) throw new StorageError("too_large");
  return text;
}

function parseEnvelope(data: unknown, fileId: string): Record<string, unknown> | null {
  if (typeof data !== "object" || data === null || Array.isArray(data)) return null;
  const obj = data as Record<string, unknown>;
  const own = Object.keys(obj);
  const shapeOk = own.length === KEYS.length && KEYS.every((k) => own.includes(k));
  return shapeOk && obj.format === FORMAT && obj.id === fileId ? obj : null;
}

/**
 * Parses and strictly validates a stored project file; the id inside must match the file name.
 * @param text - File contents.
 * @param fileName - Directory entry name the text was read from.
 * @returns The validated record.
 * @throws StorageError `io` for a corrupt or tampered file.
 */
export function parseRecord(text: string, fileName: string): ProjectRecord {
  const id = idFromFileName(fileName);
  try {
    const obj = id ? parseEnvelope(JSON.parse(text), id) : null;
    const nb = obj ? validateNotebook(obj.notebook) : null;
    const title = obj ? normalizeTitle(obj.title) : null;
    const revision = obj?.revision;
    const stamp = typeof obj?.updatedAt === "string" ? obj.updatedAt : "";
    if (!id || !nb?.ok || !title || !Number.isSafeInteger(revision) || (revision as number) < 1 || Number.isNaN(Date.parse(stamp))) {
      throw new StorageError("io");
    }
    return { meta: makeMeta(id, title, revision as number, stamp, nb.value), notebook: nb.value };
  } catch {
    throw new StorageError("io", "This notebook file is corrupt.");
  }
}
