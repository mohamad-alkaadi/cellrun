import { afterEach, describe, expect, it, vi } from "vitest";
import { handleShutdown } from "@/lib/api/shutdown-handler";

const req = (headers: Record<string, string> = {}) =>
  new Request("http://127.0.0.1:41509/api/shutdown", {
    method: "POST",
    body: "{}",
    headers: { host: "127.0.0.1:41509", "content-type": "application/json", "x-cellrun-request": "1", ...headers },
  });

afterEach(() => vi.unstubAllEnvs());

describe("POST /api/shutdown", () => {
  it("answers 404 and never exits unless the CLI started the server", async () => {
    const exit = vi.fn();
    vi.stubEnv("CELLRUN_CLI", "");
    expect((await handleShutdown(req(), exit)).status).toBe(404);
    vi.stubEnv("CELLRUN_CLI", "true");
    expect((await handleShutdown(req(), exit)).status).toBe(404);
    expect(exit).not.toHaveBeenCalled();
  });

  it("answers 403 for bad hosts, foreign origins, cross-site fetches and a missing client header", () => {
    vi.stubEnv("CELLRUN_CLI", "1");
    const exit = vi.fn();
    const cases: Record<string, string>[] = [{ host: "evil.com" }, { origin: "https://evil.com" }, { "sec-fetch-site": "cross-site" }, { "x-cellrun-request": "0" }, { "content-type": "text/plain" }];
    for (const bad of cases) {
      expect(handleShutdown(req(bad), exit).status).toBe(403);
    }
    expect(exit).not.toHaveBeenCalled();
  });

  it("exits exactly once for a guarded request and sends no-store", async () => {
    vi.stubEnv("CELLRUN_CLI", "1");
    const exit = vi.fn();
    const res = handleShutdown(req({ origin: "http://127.0.0.1:41509", "sec-fetch-site": "same-origin" }), exit);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ ok: true });
    expect(exit).toHaveBeenCalledTimes(1);
  });
});
