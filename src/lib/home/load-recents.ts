import { toStorageError } from "../storage/errors";
import { listProjects } from "../storage/store";
import type { ProjectMeta } from "../storage/types";

/** Recents as the home page receives them from the server. */
export interface RecentsSnapshot {
  projects: ProjectMeta[];
  skipped: number;
  error: string | null;
}

/**
 * Loads the recents list for the server-rendered home page; a broken workspace becomes a message, not a crash.
 * @returns Notebooks, skipped-file count and an optional path-free error.
 */
export async function loadRecents(): Promise<RecentsSnapshot> {
  try {
    const { projects, skipped } = await listProjects();
    return { projects, skipped, error: null };
  } catch (error) {
    return { projects: [], skipped: 0, error: toStorageError(error).message };
  }
}
