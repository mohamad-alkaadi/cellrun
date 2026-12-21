import type { Language } from "./types";

/** Allowlisted, path-free availability report for one language. */
export interface LanguageAvailability {
  language: Language;
  available: boolean;
  versionLabel?: string;
  missingTools?: string[];
}
