import type { Notebook } from "../notebook/types";
import type { Language } from "../runners/types";

/** Metadata shown in the recents list and returned by every project API call. */
export interface ProjectMeta {
  id: string;
  title: string;
  language: Language;
  cellCount: number;
  revision: number;
  updatedAt: string;
}

/** A saved notebook together with its metadata. */
export interface ProjectRecord {
  meta: ProjectMeta;
  notebook: Notebook;
}

/** Result of listing the workspace: readable projects plus how many files were skipped as unreadable. */
export interface ProjectListing {
  projects: ProjectMeta[];
  skipped: number;
}

/** Machine-readable failure kinds; each maps to one HTTP status and one fixed, path-free message. */
export type StorageErrorCode =
  | "invalid" | "not_found" | "conflict" | "too_large" | "unsafe" | "disk_full" | "read_only" | "denied" | "io";
