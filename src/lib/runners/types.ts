/** Languages supported by the runners (Phases 1–5). */
export const LANGUAGES = ["c", "cpp", "go", "rust", "csharp", "java", "javascript", "typescript"] as const;

export type Language = (typeof LANGUAGES)[number];

/** Input shared by every runner: the language and cells 1..N (code only). */
export interface RunRequest {
  language: Language;
  cellsUpToN: string[];
}

/** Output shared by every runner. */
export interface RunResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  generatedSource: string;
  executionTimeMs: number;
  /**
   * Stdout of each cell (same order as `cellsUpToN`), present when the program actually ran.
   * A cell that only declares things maps to "".
   */
  cellOutputs?: string[];
  /**
   * Index of the cell execution ended in, set only when the run stopped early or failed
   * (non-zero exit, crash, timeout, early exit). Later cells were not reached.
   */
  stoppedAt?: number;
}

/** Contract every language adapter implements. */
export interface LanguageRunner {
  language: Language;
  run(request: RunRequest): Promise<RunResult>;
}

/**
 * Type guard for the language allowlist.
 * @param value - Any untrusted value.
 * @returns True when the value is a supported language id.
 */
export function isLanguage(value: unknown): value is Language {
  return typeof value === "string" && (LANGUAGES as readonly string[]).includes(value);
}
