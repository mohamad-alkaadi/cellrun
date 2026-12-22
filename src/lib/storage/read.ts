import path from "node:path";
import { StorageError } from "./errors";
import { fsOps } from "./fs-ops";
import { notebookPath } from "./ids";
import { MAX_PROJECT_FILE_BYTES, parseRecord } from "./record";
import type { ProjectRecord } from "./types";

/**
 * Checks with lstat that the path is a plain file (symlinks, directories and devices are refused).
 * @param file - Absolute path inside the workspace.
 * @returns File size in bytes.
 * @throws StorageError `not_found` when missing, `unsafe` for symlinks and non-files.
 */
export async function assertRegularFile(file: string): Promise<number> {
  const info = await fsOps.lstat(file).catch((error: { code?: string }) => {
    throw new StorageError(error.code === "ENOENT" ? "not_found" : "io");
  });
  if (info.isSymbolicLink() || !info.isFile()) throw new StorageError("unsafe");
  return info.size;
}

/**
 * Reads and validates one saved notebook.
 * @param root - Workspace root.
 * @param id - Notebook id (validated against the allowlist).
 * @returns The validated record.
 * @throws StorageError for malformed ids, missing, unsafe, oversized or corrupt files.
 */
export async function readRecord(root: string, id: string): Promise<ProjectRecord> {
  const file = notebookPath(root, id);
  const size = await assertRegularFile(file);
  if (size > MAX_PROJECT_FILE_BYTES) throw new StorageError("too_large");
  return parseRecord(await fsOps.readFile(file, "utf8"), path.basename(file));
}
