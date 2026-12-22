import { createInitialCell } from "../notebook/cells";
import type { Notebook } from "../notebook/types";
import type { Language } from "../runners/types";
import { sweepStaleTmp, atomicWriteFile } from "./atomic";
import { StorageError, toStorageError } from "./errors";
import { fsOps } from "./fs-ops";
import { idFromFileName, newNotebookId, notebookPath } from "./ids";
import { withLock } from "./lock";
import { assertRegularFile, readRecord } from "./read";
import { makeMeta, normalizeTitle, serializeRecord } from "./record";
import type { ProjectListing, ProjectMeta, ProjectRecord } from "./types";
import { ensureWorkspace } from "./workspace";

const MAX_LISTED_FILES = 2000;

/** Revision guard inputs shared by save and rename. */
export interface RevisionGuard {
  expectedRevision: number;
  overwrite?: boolean;
}

/** Runs a storage job inside the workspace and maps any failure to a path-free StorageError. */
async function inWorkspace<T>(job: (root: string) => Promise<T>): Promise<T> {
  try {
    return await job(await ensureWorkspace());
  } catch (error) {
    throw toStorageError(error);
  }
}

function requireTitle(raw: unknown): string {
  const title = normalizeTitle(raw);
  if (!title) throw new StorageError("invalid", "Title must be 1–100 printable characters.");
  return title;
}

function checkRevision(current: ProjectMeta, guard: RevisionGuard): void {
  if (guard.overwrite === true || current.revision === guard.expectedRevision) return;
  throw new StorageError("conflict", undefined, { revision: current.revision, updatedAt: current.updatedAt });
}

async function writeRecord(root: string, record: ProjectRecord): Promise<ProjectRecord> {
  await atomicWriteFile(notebookPath(root, record.meta.id), serializeRecord(record));
  return record;
}

function nextRecord(current: ProjectMeta, title: string, notebook: Notebook): ProjectRecord {
  const meta = makeMeta(current.id, title, current.revision + 1, new Date().toISOString(), notebook);
  return { meta, notebook };
}

/**
 * Builds an empty notebook with one empty code cell.
 * @param language - Language of the new notebook.
 * @returns A fresh notebook document.
 */
export function emptyNotebook(language: Language): Notebook {
  return { version: 1, language, cells: [createInitialCell()] };
}

/**
 * Lists saved notebooks, newest first; unreadable files are skipped and counted.
 * @returns Metadata list plus the number of skipped files.
 */
export function listProjects(): Promise<ProjectListing> {
  return inWorkspace(async (root) => {
    await sweepStaleTmp(root);
    const names = (await fsOps.readdir(root)).filter((n) => idFromFileName(n) !== null);
    const ids = names.slice(0, MAX_LISTED_FILES).map((n) => idFromFileName(n) as string);
    const results = await Promise.all(ids.map((id) => readRecord(root, id).then((r) => r.meta, () => null)));
    const projects = results.filter((m): m is ProjectMeta => m !== null);
    projects.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id));
    return { projects, skipped: names.length - projects.length };
  });
}

/**
 * Creates a notebook (revision 1) from a title and a validated notebook document.
 * @param title - Human-readable title (stored inside the JSON only).
 * @param notebook - Validated notebook.
 * @returns The saved record.
 */
export function createProject(title: string, notebook: Notebook): Promise<ProjectRecord> {
  return inWorkspace(async (root) => {
    const id = newNotebookId();
    const meta = makeMeta(id, requireTitle(title), 1, new Date().toISOString(), notebook);
    return writeRecord(root, { meta, notebook });
  });
}

/**
 * Loads one notebook with its metadata.
 * @param id - Notebook id.
 * @returns The record.
 */
export function loadProject(id: string): Promise<ProjectRecord> {
  return inWorkspace(async (root) => {
    void sweepStaleTmp(root);
    return readRecord(root, id);
  });
}

/**
 * Overwrites a notebook atomically when the revision matches (or `overwrite` is true).
 * @param id - Notebook id.
 * @param notebook - Validated notebook to store.
 * @param guard - Expected revision and optional overwrite flag.
 * @param title - Optional new title saved in the same write.
 * @returns The saved record with revision + 1.
 * @throws StorageError `conflict` (with disk revision) when the file moved ahead.
 */
export function saveProject(id: string, notebook: Notebook, guard: RevisionGuard, title?: string): Promise<ProjectRecord> {
  return withLock(id, () => inWorkspace(async (root) => {
    const current = await readRecord(root, id);
    checkRevision(current.meta, guard);
    return writeRecord(root, nextRecord(current.meta, title === undefined ? current.meta.title : requireTitle(title), notebook));
  }));
}

/**
 * Renames a notebook atomically, respecting the revision guard.
 * @param id - Notebook id.
 * @param title - New title.
 * @param guard - Expected revision and optional overwrite flag.
 * @returns The saved record with revision + 1.
 */
export function renameProject(id: string, title: string, guard: RevisionGuard): Promise<ProjectRecord> {
  return withLock(id, () => inWorkspace(async (root) => {
    const current = await readRecord(root, id);
    checkRevision(current.meta, guard);
    return writeRecord(root, nextRecord(current.meta, requireTitle(title), current.notebook));
  }));
}

/**
 * Deletes a notebook file (corrupt files can be deleted too; symlinks are refused).
 * @param id - Notebook id.
 */
export function deleteProject(id: string): Promise<void> {
  return withLock(id, () => inWorkspace(async (root) => {
    const file = notebookPath(root, id);
    await assertRegularFile(file);
    await fsOps.rm(file);
  }));
}
