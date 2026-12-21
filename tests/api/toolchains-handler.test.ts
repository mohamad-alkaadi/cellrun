import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { handleToolchains, resetRefreshCooldown } from "@/lib/api/toolchains-handler";
import { resetToolchainCache } from "@/lib/runners/toolchain";
import { ALL_TOOLS, fakeTools } from "../helpers/fake-toolchain";

const req = (url = "http://localhost:3000/api/toolchains", headers: Record<string, string> = {}) =>
  new Request(url, { headers: { host: "localhost:3000", "x-cellrun-request": "1", ...headers } });

beforeEach(() => { resetToolchainCache(); resetRefreshCooldown(); });
afterEach(() => vi.restoreAllMocks());

describe("GET /api/toolchains", () => {
  it("returns no-store DTOs without any leaked paths", async () => {
    fakeTools({ ...ALL_TOOLS, java: null });
    const res = await handleToolchains(req());
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = await res.json();
    expect(body.languages).toHaveLength(8);
    expect(Object.keys(body.languages[0]).sort()).toEqual(["available", "language", "versionLabel"]);
    expect(JSON.stringify(body)).not.toMatch(/\/home|\/usr|\/tmp/);
  });

  it("guards host, origin, cross-site fetches and the client header", async () => {
    fakeTools(ALL_TOOLS);
    expect((await handleToolchains(req(undefined, { host: "evil.com" }))).status).toBe(403);
    expect((await handleToolchains(req(undefined, { origin: "http://evil.com" }))).status).toBe(403);
    expect((await handleToolchains(req(undefined, { "sec-fetch-site": "cross-site" }))).status).toBe(403);
    const noHeader = new Request("http://localhost:3000/api/toolchains", { headers: { host: "localhost:3000" } });
    expect((await handleToolchains(noHeader)).status).toBe(403);
  });

  it("refresh re-probes, but a second refresh inside the cooldown reuses the cache", async () => {
    const spawn = fakeTools({ ...ALL_TOOLS, rustc: null });
    await handleToolchains(req());
    fakeTools(ALL_TOOLS);
    const first = await (await handleToolchains(req("http://localhost:3000/api/toolchains?refresh=1"))).json();
    expect(first.languages.find((l: { language: string }) => l.language === "rust").available).toBe(true);
    const calls = spawn.mock.calls.length;
    fakeTools({ ...ALL_TOOLS, rustc: null });
    const second = await (await handleToolchains(req("http://localhost:3000/api/toolchains?refresh=1"))).json();
    expect(second.languages.find((l: { language: string }) => l.language === "rust").available).toBe(true);
    expect(calls).toBeGreaterThan(0);
  });
});
