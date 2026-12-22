import os from "node:os";
import path from "node:path";
import { StorageError, toStorageError } from "./errors";
import { fsOps } from "./fs-ops";

/**
 * Absolute workspace folder: CELLRUN_WORKSPACE when set, otherwise `~/CellRun`. Never relative to cwd by default.
 * @returns Resolved directory path.
 */
export function workspaceRoot(): string {
  const configured = process.env.CELLRUN_WORKSPACE?.trim();
  return configured ? path.resolve(configured) : path.join(os.homedir(), "CellRun");
}

/**
 * Creates the workspace lazily (0700 on POSIX) and refuses a symlinked or non-directory root.
 * Only the final folder is checked, so symlinked OS parents such as `/var` keep working.
 * @returns The resolved workspace root.
 * @throws StorageError when the folder cannot be created or is unsafe.
 */
export async function ensureWorkspace(): Promise<string> {
  const root = workspaceRoot();
  try {
    await fsOps.mkdir(root, process.platform === "win32" ? { recursive: true } : { recursive: true, mode: 0o700 });
    const info = await fsOps.lstat(root);
    if (info.isSymbolicLink() || !info.isDirectory()) throw new StorageError("unsafe");
    return root;
  } catch (error) {
    throw toStorageError(error);
  }
}
