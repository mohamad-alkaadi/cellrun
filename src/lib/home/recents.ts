import { LANGUAGE_LABELS } from "../toolchains/status";
import type { ProjectMeta } from "../storage/types";

/** How many recents show before "See more". */
export const RECENTS_PREVIEW = 8;

/**
 * Filters notebooks by a search query matching the title or the language name (case-insensitive).
 * @param projects - Notebooks, already sorted.
 * @param query - Raw search text.
 * @returns The matching notebooks in the same order.
 */
export function filterProjects(projects: ProjectMeta[], query: string): ProjectMeta[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return projects;
  return projects.filter((p) => p.title.toLowerCase().includes(needle) || LANGUAGE_LABELS[p.language].toLowerCase().includes(needle));
}

/**
 * Formats a stored timestamp for the recents list; a fixed locale keeps server and client output identical.
 * @param iso - ISO timestamp.
 * @returns A short date and time, or an empty string for an invalid date.
 */
export function formatUpdated(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
}

/**
 * Derives a notebook title from an imported file name.
 * @param fileName - Name of the picked file.
 * @returns A title of at most 100 characters ("Imported notebook" when nothing usable remains).
 */
export function titleFromFileName(fileName: string): string {
  // eslint-disable-next-line no-control-regex
  const base = fileName.replace(/\.cellrun\.json$|\.json$/i, "").replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  return (base || "Imported notebook").slice(0, 100);
}

/**
 * Makes a title safe to use as a downloaded file name on every OS.
 * @param title - Notebook title.
 * @returns A name without forbidden characters or reserved Windows names.
 */
export function safeFileName(title: string): string {
  // eslint-disable-next-line no-control-regex
  const cleaned = title.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").replace(/[. ]+$/, "").trim().slice(0, 80);
  const reserved = /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(cleaned);
  return !cleaned || reserved ? "notebook" : cleaned;
}

/**
 * Default title of a notebook created from a language card.
 * @param language - Language label such as "C++".
 * @returns For example "Untitled C++ notebook".
 */
export function defaultTitle(language: string): string {
  return `Untitled ${language} notebook`;
}
