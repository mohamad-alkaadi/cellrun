import { randomBytes } from "node:crypto";
import type { RunResult } from "./types";

/** A generated program plus which cell (if any) owns a user-written `main`. */
export interface Built {
  source: string;
  /** Index of the cell defining its own entry point; markers are not injected in that case. */
  mainOwner: number | null;
}

/** Builds the merged program; with a token, every cell's statements are preceded by a flushed marker. */
export type Builder = (cells: string[], token?: string) => Built;

/** What `finishRun` needs to turn raw stdout into per-cell output. */
export interface Plan {
  token: string;
  count: number;
  owner: number | null;
  /** Generated source without markers (what the user sees). */
  clean: string;
}

/**
 * The text a program prints at the start of cell `index`. Printable, free of `%`, quotes and backslashes,
 * and unguessable (128-bit random token), so it can sit inside any string literal and never occurs in real output.
 * @param token - Per-run random token.
 * @param index - Zero-based cell index.
 * @returns The marker string.
 */
export function marker(token: string, index: number): string {
  return `@@cr-${token}-${index}@@`;
}

/**
 * Flattens every cell's statements into one list. With a token, each cell's flushed marker is glued onto the
 * same line as its first statement (cells without statements hand theirs to the next cell), so the generated
 * program keeps exactly the line numbers of the source shown to the user and compiler errors still match it.
 * @param perCell - Statements of each cell, already terminated for their language.
 * @param token - Per-run token, or undefined for the clean program.
 * @param statement - Builds the language's "flush, print this text, flush" statement.
 * @returns Statements in execution order.
 */
export function withMarkers(perCell: string[][], token: string | undefined, statement: (text: string) => string): string[] {
  if (!token) return perCell.flat();
  const out: string[] = [];
  let pending = "";
  perCell.forEach((stmts, i) => {
    pending += `${statement(marker(token, i))} `;
    stmts.forEach((s) => {
      out.push(pending + s);
      pending = "";
    });
  });
  return pending ? [...out, pending.trim()] : out;
}

/**
 * Prepares one run: the clean source for display and the instrumented source to execute.
 * @param cells - Code cell sources 1..N.
 * @param build - Language builder.
 * @returns The source to compile and the plan for `finishRun`.
 */
export function planRun(cells: string[], build: Builder): { source: string; plan: Plan } {
  const token = randomBytes(16).toString("hex");
  const clean = build(cells);
  const marked = clean.mainOwner === null ? build(cells, token) : clean;
  return { source: marked.source, plan: { token, count: cells.length, owner: clean.mainOwner, clean: clean.source } };
}

/**
 * Splits stdout at the markers. Text before the first marker (e.g. static initialisers) belongs to cell 0.
 * @param stdout - Raw stdout containing markers.
 * @param token - Per-run token.
 * @param count - Number of cells.
 * @returns Per-cell output, how many cells were reached, and stdout with every marker removed.
 */
export function sliceOutputs(stdout: string, token: string, count: number): { outputs: string[]; reached: number; clean: string } {
  const pattern = new RegExp(`@@cr-${token}-(\\d+)@@`, "g");
  const outputs = Array<string>(count).fill("");
  let current = 0;
  let reached = 0;
  let last = 0;
  for (const m of stdout.matchAll(pattern)) {
    outputs[current] += stdout.slice(last, m.index);
    current = Math.min(Number(m[1]), count - 1);
    reached = Math.max(reached, current + 1);
    last = m.index + m[0].length;
  }
  outputs[current] += stdout.slice(last);
  return { outputs, reached, clean: outputs.join("") };
}

function withoutSlices(result: RunResult, plan: Plan): RunResult {
  return { ...result, generatedSource: plan.clean };
}

/**
 * Converts a raw run into the final result: marker-free stdout and source, plus per-cell output.
 * Compile errors and crashes before the first marker leave `cellOutputs` unset (the UI shows the whole result).
 * @param result - Result of running the instrumented program.
 * @param plan - Plan from `planRun`.
 * @returns The result for the API.
 */
export function finishRun(result: RunResult, plan: Plan): RunResult {
  const base = withoutSlices(result, plan);
  const failed = result.exitCode !== 0;
  if (plan.owner !== null) {
    if (failed && result.stdout === "") return base;
    const outputs = Array<string>(plan.count).fill("");
    outputs[plan.owner] = result.stdout;
    return { ...base, cellOutputs: outputs, ...(failed ? { stoppedAt: plan.owner } : {}) };
  }
  if (!result.stdout.includes(marker(plan.token, 0))) return base;
  const { outputs, reached, clean } = sliceOutputs(result.stdout, plan.token, plan.count);
  const stopped = failed || reached < plan.count;
  return { ...base, stdout: clean, cellOutputs: outputs, ...(stopped ? { stoppedAt: Math.max(reached - 1, 0) } : {}) };
}

/** Removes marker text that a compiler or runtime may have echoed from a source line into stderr. */
function scrubMarkers(text: string, token: string): string {
  return text.replace(new RegExp(`@@cr-${token}-\\d+@@`, "g"), "");
}

/**
 * Runs the whole pipeline for one language: plan, execute the instrumented source, finish.
 * If the instrumented program fails before it reaches its first marker (a compile error, a syntax error),
 * the clean source is run instead, so diagnostics keep exact line/column positions and never show markers.
 * @param cells - Code cell sources 1..N.
 * @param build - Language builder.
 * @param execute - Compiles and runs a source string.
 * @returns The final result.
 */
export async function runPlanned(cells: string[], build: Builder, execute: (source: string) => Promise<RunResult>): Promise<RunResult> {
  const { source, plan } = planRun(cells, build);
  const raw = await execute(source);
  const early = plan.owner === null && raw.exitCode !== 0 && raw.exitCode !== 124 && raw.exitCode !== 127 && !raw.stdout.includes(marker(plan.token, 0));
  const result = early ? await execute(plan.clean) : raw;
  return finishRun({ ...result, stderr: scrubMarkers(result.stderr, plan.token) }, plan);
}
