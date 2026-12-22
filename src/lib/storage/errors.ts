import type { StorageErrorCode } from "./types";

const MESSAGES: Record<StorageErrorCode, string> = {
  invalid: "The request is not valid.",
  not_found: "Notebook not found.",
  conflict: "This notebook changed on disk since you opened it.",
  too_large: "Notebook is too large.",
  unsafe: "The workspace folder or notebook file is not safe to use.",
  disk_full: "The disk is full. Free some space and try again.",
  read_only: "The workspace folder is read-only. Choose a writable folder with CELLRUN_WORKSPACE.",
  denied: "Permission denied for the workspace folder.",
  io: "Could not read or write the workspace folder.",
};

/** HTTP status for each failure kind. */
export const STATUS: Record<StorageErrorCode, number> = {
  invalid: 400, not_found: 404, conflict: 409, too_large: 413, unsafe: 422,
  disk_full: 507, read_only: 503, denied: 403, io: 500,
};

/** Failure with a fixed user-safe message; never carries host paths. */
export class StorageError extends Error {
  readonly code: StorageErrorCode;
  readonly detail: { revision: number; updatedAt: string } | null;

  /**
   * @param code - Failure kind.
   * @param message - Optional replacement for the default fixed message (must be path-free).
   * @param detail - Disk revision info attached to conflicts.
   */
  constructor(code: StorageErrorCode, message?: string, detail: { revision: number; updatedAt: string } | null = null) {
    super(message ?? MESSAGES[code]);
    this.code = code;
    this.detail = detail;
  }
}

const BY_ERRNO: Record<string, StorageErrorCode> = {
  ENOSPC: "disk_full", EDQUOT: "disk_full", EROFS: "read_only", ENOENT: "not_found",
  EACCES: "denied", EPERM: "denied", ELOOP: "unsafe",
};

/**
 * Turns any thrown value into a StorageError, dropping the original message (it may contain paths).
 * @param error - Thrown value from fs or validation code.
 * @returns A StorageError with a fixed message.
 */
export function toStorageError(error: unknown): StorageError {
  if (error instanceof StorageError) return error;
  const errno = (error as { code?: unknown } | null)?.code;
  return new StorageError(typeof errno === "string" && BY_ERRNO[errno] ? BY_ERRNO[errno] : "io");
}
