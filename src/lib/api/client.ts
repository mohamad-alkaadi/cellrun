import type { Language, RunResult } from "../runners/types";
import { CLIENT_HEADER } from "./limits";

function isRunResult(value: unknown): value is RunResult {
  const v = value as Record<string, unknown> | null;
  return (
    typeof v === "object" && v !== null &&
    typeof v.stdout === "string" && typeof v.stderr === "string" &&
    typeof v.exitCode === "number" && typeof v.generatedSource === "string" &&
    typeof v.executionTimeMs === "number"
  );
}

/**
 * Sends cells 1..N to the local runner API.
 * @param language - Selected language id.
 * @param cellsUpToN - Source of each code cell up to the target cell.
 * @returns The validated run result.
 * @throws Error with a user-safe message when the request fails.
 */
export async function executeCells(language: Language, cellsUpToN: string[]): Promise<RunResult> {
  const response = await fetch("/api/execute", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", [CLIENT_HEADER]: "1" },
    body: JSON.stringify({ language, cellsUpToN }),
  });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new Error((data as { error?: string } | null)?.error ?? "Request failed.");
  if (!isRunResult(data)) throw new Error("Unexpected response from runner.");
  return data;
}
