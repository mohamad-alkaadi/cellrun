import { describe, expect, it } from "vitest";
import { checkLocalRequest } from "@/lib/api/guard-origin";

const base = { host: "localhost:3000", "content-type": "application/json", "x-cellrun-request": "1" };
const h = (extra: Record<string, string> = {}, drop: string[] = []) => {
  const entries = Object.entries({ ...base, ...extra }).filter(([k]) => !drop.includes(k));
  return new Headers(entries);
};

describe("checkLocalRequest", () => {
  it("allows same-origin local requests", () => {
    expect(checkLocalRequest(h({ origin: "http://localhost:3000", "sec-fetch-site": "same-origin" }))).toBeNull();
    expect(checkLocalRequest(h({ host: "127.0.0.1:3000" }))).toBeNull();
    expect(checkLocalRequest(h({ host: "[::1]:3000" }))).toBeNull();
  });

  it("blocks non-local hosts (DNS rebinding)", () => {
    expect(checkLocalRequest(h({ host: "evil.example.com" }))).not.toBeNull();
  });

  it("blocks foreign origins and cross-site fetches", () => {
    expect(checkLocalRequest(h({ origin: "https://evil.example" }))).not.toBeNull();
    expect(checkLocalRequest(h({ "sec-fetch-site": "cross-site" }))).not.toBeNull();
  });

  it("requires JSON content type and the client header", () => {
    expect(checkLocalRequest(h({ "content-type": "text/plain" }))).not.toBeNull();
    expect(checkLocalRequest(h({}, ["x-cellrun-request"]))).not.toBeNull();
  });
});

describe("CELLRUN_ALLOWED_HOSTS", () => {
  it("is empty by default and opt-in for deployments", () => {
    delete process.env.CELLRUN_ALLOWED_HOSTS;
    expect(checkLocalRequest(h({ host: "app.vercel.app" }))).not.toBeNull();
    process.env.CELLRUN_ALLOWED_HOSTS = "app.vercel.app, other.example";
    try {
      expect(checkLocalRequest(h({ host: "app.vercel.app", origin: "https://app.vercel.app" }))).toBeNull();
      expect(checkLocalRequest(h({ host: "evil.com" }))).not.toBeNull();
    } finally {
      delete process.env.CELLRUN_ALLOWED_HOSTS;
    }
  });
});

describe("checkLocalHost (server-rendered pages)", () => {
  it("allows local hosts and blocks DNS-rebinding hosts", async () => {
    const { checkLocalHost } = await import("@/lib/api/guard-origin");
    expect(checkLocalHost(new Headers({ host: "localhost:3000" }))).toBeNull();
    expect(checkLocalHost(new Headers({ host: "127.0.0.1:3100" }))).toBeNull();
    expect(checkLocalHost(new Headers({ host: "evil.example" }))).toBe("Host not allowed.");
    expect(checkLocalHost(new Headers())).toBe("Host not allowed.");
  });
});
