import { cRunner } from "./c";
import { cppRunner } from "./cpp";
import { goRunner } from "./go";
import { csharpRunner } from "./csharp";
import { javaRunner } from "./java";
import { makeNodeRunner } from "./javascript";
import { rustRunner } from "./rust";
import type { Language, LanguageRunner } from "./types";

const RUNNERS: Record<Language, LanguageRunner> = {
  c: cRunner,
  cpp: cppRunner,
  go: goRunner,
  rust: rustRunner,
  csharp: csharpRunner,
  java: javaRunner,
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
