import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, vi } from "vitest";
import type { Notebook } from "@/lib/notebook/types";

export const NB: Notebook = { version: 1, language: "go", cells: [{ id: "a", type: "code", source: "x := 1" }] };

/** Gives every test a fresh, not-yet-created workspace folder via CELLRUN_WORKSPACE. */
export function useTempWorkspace(): { dir: () => string; root: () => string } {
  let base = "";
  beforeEach(async () => {
    base = await mkdtemp(path.join(os.tmpdir(), "cellrun-ws-test-"));
    process.env.CELLRUN_WORKSPACE = path.join(base, "ws");
  });
  afterEach(async () => {
    vi.restoreAllMocks();
    delete process.env.CELLRUN_WORKSPACE;
    await rm(base, { recursive: true, force: true });
  });
  return { dir: () => base, root: () => path.join(base, "ws") };
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
