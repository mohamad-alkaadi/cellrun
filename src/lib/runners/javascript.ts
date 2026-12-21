import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { RUN_TIMEOUT_MS, normalizeProc, toRunResult } from "./finalize";
import { buildJsSource } from "./js-source";
import { spawnLimited, withTempDir } from "./sandbox";
import type { Language, LanguageRunner, RunResult } from "./types";

const FILE_NAMES: Record<"javascript" | "typescript", string> = {
  javascript: "main.mjs",
  typescript: "main.mts",
};

async function execute(dir: string, file: string, source: string, startedAt: number): Promise<RunResult> {
  await writeFile(join(dir, file), source, "utf8");
  const proc = await spawnLimited("node", [file], { cwd: dir, timeoutMs: RUN_TIMEOUT_MS });
  return toRunResult(normalizeProc(proc, "node", RUN_TIMEOUT_MS), source, startedAt);
}

/**
 * Creates a node-backed runner (TypeScript uses node's type stripping).
 * @param language - Either "javascript" or "typescript".
 * @returns A LanguageRunner for that language.
 */
export function makeNodeRunner(language: Extract<Language, "javascript" | "typescript">): LanguageRunner {
  return {
    language,
    async run({ cellsUpToN }) {
      const startedAt = Date.now();
      const source = buildJsSource(cellsUpToN);
      return withTempDir((dir) => execute(dir, FILE_NAMES[language], source, startedAt));
    },
  };
}
