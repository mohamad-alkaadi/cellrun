import { ProjectApiError } from "../api/projects-client";

/** Save state shown in the toolbar badge. */
export type SaveStatus = "saved" | "unsaved" | "saving" | "failed";

/** What is on disk when another tab or window saved first. */
export interface Conflict {
  revision: number;
  updatedAt: string;
}

/** Badge text per status. */
export const SAVE_LABELS: Record<SaveStatus, string> = {
  saved: "Saved", unsaved: "Unsaved", saving: "Saving…", failed: "Save failed",
};

/** Quiet period after the last edit before an automatic save starts. */
export const AUTOSAVE_MS = 1500;

/**
 * Splits a failed save into a user-safe message and, for 409 responses, the disk revision.
 * @param error - Thrown value from the projects client.
 * @returns Message plus a conflict (or null).
 */
export function classifySaveError(error: unknown): { message: string; conflict: Conflict | null } {
  if (error instanceof ProjectApiError && error.status === 409 && error.revision !== undefined) {
    return {
      message: "This notebook was changed on disk since you opened it.",
      conflict: { revision: error.revision, updatedAt: error.updatedAt ?? "" },
    };
  }
  return { message: error instanceof Error ? error.message : "Could not save the notebook.", conflict: null };
}
