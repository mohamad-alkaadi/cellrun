import type { LanguageAvailability } from "../runners/availability-types";
import { LANGUAGES, type Language } from "../runners/types";

/** Human-readable language names. */
export const LANGUAGE_LABELS: Record<Language, string> = {
  c: "C", cpp: "C++", go: "Go", rust: "Rust", csharp: "C#", java: "Java", javascript: "JavaScript", typescript: "TypeScript",
};

/** Short stamp marks for the language index tabs, such as `[GO]` or `[C++]`. */
export const LANGUAGE_STAMPS: Record<Language, string> = {
  c: "C", cpp: "C++", go: "GO", rust: "RS", csharp: "C#", java: "JV", javascript: "JS", typescript: "TS",
};

/**
 * Turns a report list into a lookup map; languages absent from the list count as unavailable.
 * @param list - Availability entries.
 * @returns A full map keyed by every language.
 */
export function toAvailabilityMap(list: LanguageAvailability[]): Record<Language, LanguageAvailability> {
  const entries = LANGUAGES.map((language) => {
    const hit = list.find((e) => e.language === language);
    return [language, hit ?? { language, available: false }] as const;
  });
  return Object.fromEntries(entries) as Record<Language, LanguageAvailability>;
}

/**
 * Languages that are not installed, in LANGUAGES order.
 * @param map - Availability map.
 * @returns Missing language ids.
 */
export function missingLanguages(map: Record<Language, LanguageAvailability>): Language[] {
  return LANGUAGES.filter((language) => !map[language].available);
}

/**
 * Picks the language a fresh notebook starts with: "c" when installed, else the first installed one.
 * @param map - Availability map.
 * @returns A language id ("c" when nothing is installed).
 */
export function pickInitialLanguage(map: Record<Language, LanguageAvailability>): Language {
  return LANGUAGES.find((language) => map[language].available) ?? "c";
}

/**
 * Message shown instead of running code for an uninstalled language.
 * @param language - The missing language.
 * @returns A short, path-free sentence.
 */
export function missingMessage(language: Language): string {
  return `${LANGUAGE_LABELS[language]} is not installed on this machine. Open the install guide to set it up.`;
}
