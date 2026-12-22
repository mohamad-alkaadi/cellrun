import { afterEach, describe, expect, it, vi } from "vitest";

let hostHeader = "";
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }), headers: async () => new Headers(hostHeader ? { host: hostHeader } : {}) }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not-found"); } }));
vi.mock("@/lib/home/load-recents", () => ({ loadRecents: async () => ({ projects: [], skipped: 0, error: null }) }));
vi.mock("@/lib/runners/availability", () => ({ getLanguageAvailability: async () => [] }));
vi.mock("@/lib/storage/store", () => ({ loadProject: async () => ({ meta: {}, notebook: {} }) }));

afterEach(() => vi.unstubAllEnvs());

const shown = async (host: string, page: "home" | "notebook") => {
  hostHeader = host;
  const element = page === "home"
    ? await (await import("@/app/page")).default()
    : await (await import("@/app/notebook/[id]/page")).default({ params: Promise.resolve({ id: "nb-00000000-0000-0000-0000-000000000000" }) });
  return JSON.stringify(element, (_k, v) => (typeof v === "function" ? v.name : v));
};

describe.each(["home", "notebook"] as const)("%s page Host check with the CLI's ephemeral port", (page) => {
  it.each(["127.0.0.1:41509", "localhost:41509", "[::1]:41509"])("renders for %s", async (host) => {
    expect(await shown(host, page)).not.toContain("Not available");
  });

  it.each(["evil.com:41509", "127.0.0.1.evil.com:41509", ""])("shows only the refusal for %j", async (host) => {
    expect(await shown(host, page)).toContain("Not available");
  });
});

describe("Quit server flag", () => {
  it("is passed to the home page only when CELLRUN_CLI=1", async () => {
    vi.stubEnv("CELLRUN_CLI", "1");
    expect(await shown("127.0.0.1:41509", "home")).toContain('"cli":true');
    vi.stubEnv("CELLRUN_CLI", "");
    expect(await shown("127.0.0.1:41509", "home")).toContain('"cli":false');
  });
});
