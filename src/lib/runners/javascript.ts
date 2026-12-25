import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { RUN_TIMEOUT_MS, normalizeProc, toRunResult } from "./finalize";
import { buildJsBuilt } from "./js-source";
import { runPlanned } from "./markers";
import { spawnLimited, withTempDir } from "./sandbox";
import { detectNodeVersion } from "./toolchain";
import { stripsTypesByDefault } from "./toolchain-parse";
import type { Language, LanguageRunner, RunResult } from "./types";

const FILE_NAMES: Record<"javascript" | "typescript", string> = {
  javascript: "main.mjs",
  typescript: "main.mts",
};

/** Clear message for Node releases that cannot run .mts files without flags. */
async function typeStrippingError(language: Language): Promise<string | undefined> {
  if (language !== "typescript") return undefined;
  const node = await detectNodeVersion();
  if (!node || stripsTypesByDefault(node)) return undefined;
  return `TypeScript cells need Node 22.18 or newer (built-in type stripping); detected Node ${node.label}.`;
}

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
      const unsupported = await typeStrippingError(language);
      return runPlanned(cellsUpToN, buildJsBuilt, async (source) => {
        if (unsupported) return toRunResult({ stdout: "", stderr: unsupported, exitCode: 1 }, source, startedAt);
        return withTempDir((dir) => execute(dir, FILE_NAMES[language], source, startedAt));
      });
    },
  };
}
