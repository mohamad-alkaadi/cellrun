import { cRunner } from "./c";
import { makeNodeRunner } from "./javascript";
import type { Language, LanguageRunner } from "./types";

const RUNNERS: Record<Language, LanguageRunner> = {
  c: cRunner,
  javascript: makeNodeRunner("javascript"),
  typescript: makeNodeRunner("typescript"),
};

/**
 * Looks up the runner for an allowlisted language.
 * @param language - A supported language id.
 * @returns The matching runner.
 */
export function getRunner(language: Language): LanguageRunner {
  return RUNNERS[language];
}
