import { ProjectApiError, renameProject } from "../api/projects-client";
import type { ProjectMeta } from "../storage/types";

/**
 * Renames a notebook; when another window saved first (409) the rename is retried on the newer revision,
 * which is safe because a rename only changes the title and keeps the content on disk.
 * @param id - Notebook id.
 * @param title - New title.
 * @param revision - Revision the list last showed.
 * @returns The updated metadata.
 */
export async function renameKeepingContent(id: string, title: string, revision: number): Promise<ProjectMeta> {
  try {
    return await renameProject(id, title, revision);
  } catch (error) {
    if (error instanceof ProjectApiError && error.status === 409 && error.revision !== undefined) {
      return renameProject(id, title, error.revision);
    }
    throw error;
  }
}
