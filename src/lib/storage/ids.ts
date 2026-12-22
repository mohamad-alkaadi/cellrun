import { randomUUID } from "node:crypto";
import path from "node:path";
import { StorageError } from "./errors";

const ID_RE = /^nb-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const FILE_RE = /^(nb-[0-9a-f-]+)\.cellrun\.json$/;

/** File extension of saved notebooks. */
export const FILE_SUFFIX = ".cellrun.json";

/**
 * Tells whether a value is a well-formed notebook id (`nb-<uuid>`); this allowlist alone rules out traversal.
 * @param value - Untrusted value.
 * @returns True for a valid id.
 */
export function isNotebookId(value: unknown): value is string {
  return typeof value === "string" && ID_RE.test(value);
}

/**
 * Creates a fresh notebook id.
 * @returns An id like `nb-<uuid>`.
 */
export function newNotebookId(): string {
  return `nb-${randomUUID()}`;
}

/**
 * Extracts the id from a workspace file name.
 * @param name - Directory entry name.
 * @returns The id, or null when the name is not a notebook file.
 */
export function idFromFileName(name: string): string | null {
  const id = FILE_RE.exec(name)?.[1] ?? null;
  return isNotebookId(id) ? id : null;
}

/**
 * Resolves the absolute file path for an id and proves it stays directly inside the workspace root.
 * @param root - Resolved workspace root.
 * @param id - Untrusted notebook id.
 * @returns Absolute path of the notebook file.
 * @throws StorageError `not_found` for a malformed id, `unsafe` when containment fails.
 */
export function notebookPath(root: string, id: unknown): string {
  if (!isNotebookId(id)) throw new StorageError("not_found");
  const target = path.resolve(root, `${id}${FILE_SUFFIX}`);
  const rel = path.relative(root, target);
  if (path.dirname(target) !== root || rel.startsWith("..") || path.isAbsolute(rel)) throw new StorageError("unsafe");
  return target;
}
