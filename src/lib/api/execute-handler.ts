import { getRunner } from "../runners";
import type { RunResult } from "../runners/types";
import { checkLocalRequest } from "./guard-origin";
import { MAX_BODY_CHARS } from "./limits";
import { scrubPaths } from "./scrub";
import { parseExecuteRequest } from "./validate-request";

function fail(status: number, error: string): Response {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

function scrubResult(result: RunResult): RunResult {
  return {
    ...result,
    stdout: scrubPaths(result.stdout),
    stderr: scrubPaths(result.stderr),
    generatedSource: scrubPaths(result.generatedSource),
    ...(result.cellOutputs ? { cellOutputs: result.cellOutputs.map(scrubPaths) } : {}),
  };
}

async function readJson(request: Request): Promise<unknown> {
  const text = await request.text();
  if (text.length > MAX_BODY_CHARS) throw new RangeError("too large");
  return JSON.parse(text);
}

/**
 * Handles POST /api/execute: guard, validate, run, scrub.
 * @param request - Incoming fetch Request.
 * @returns JSON response with a RunResult or a generic error.
 */
export async function handleExecute(request: Request): Promise<Response> {
  const denied = checkLocalRequest(request.headers);
  if (denied) return fail(403, denied);
  let body: unknown;
  try {
    body = await readJson(request);
  } catch (error) {
    return error instanceof RangeError ? fail(413, "Request too large.") : fail(400, "Invalid JSON.");
  }
  const parsed = parseExecuteRequest(body);
  if (!parsed.ok) return fail(400, parsed.error);
  try {
    const result = await getRunner(parsed.value.language).run(parsed.value);
    return Response.json(scrubResult(result), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return fail(500, "Execution failed.");
  }
}
