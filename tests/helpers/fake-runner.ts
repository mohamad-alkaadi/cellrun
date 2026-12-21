import { vi } from "vitest";

/** Installs a fetch mock that answers /api/execute with a canned run result. */
export function mockExecute(overrides: Record<string, unknown> = {}) {
  const result = { stdout: "hello\n", stderr: "", exitCode: 0, generatedSource: "SRC", executionTimeMs: 12, ...overrides };
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(result), { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
