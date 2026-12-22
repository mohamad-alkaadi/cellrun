import { describe, expect, it } from "vitest";
import { checkLocalGet, checkLocalHost, checkLocalRequest } from "@/lib/api/guard-origin";

const PORT = "41509";
const post = (extra: Record<string, string>) =>
  new Headers({ host: `127.0.0.1:${PORT}`, "content-type": "application/json", "x-cellrun-request": "1", ...extra });

describe("ephemeral localhost ports (CLI picks a free port)", () => {
  it("allows 127.0.0.1, localhost and [::1] on any port for pages and APIs", () => {
    for (const host of [`127.0.0.1:${PORT}`, `localhost:${PORT}`, `[::1]:${PORT}`, "127.0.0.1:1", "localhost:65535"]) {
      expect(checkLocalHost(new Headers({ host }))).toBeNull();
      expect(checkLocalRequest(post({ host, origin: `http://${host}`, "sec-fetch-site": "same-origin" }))).toBeNull();
      expect(checkLocalGet(new Headers({ host, "x-cellrun-request": "1" }))).toBeNull();
    }
  });

  it("keeps DNS-rebinding protection: look-alike and foreign hosts are refused", () => {
    for (const host of [`127.0.0.1.evil.com:${PORT}`, `localhost.evil.com:${PORT}`, `evil.com:${PORT}`, `169.254.169.254:${PORT}`, `0.0.0.0:${PORT}`, ""]) {
      expect(checkLocalHost(new Headers(host ? { host } : {}))).not.toBeNull();
      expect(checkLocalRequest(post({ host }))).not.toBeNull();
    }
  });

  it("refuses a cross-origin page even when it is also on localhost (different port)", () => {
    expect(checkLocalRequest(post({ origin: "http://localhost:3000" }))).toBe("Origin does not match Host.");
    expect(checkLocalRequest(post({ origin: `http://localhost:${PORT}` }))).toBe("Origin does not match Host.");
    expect(checkLocalRequest(post({ origin: `http://127.0.0.1:${PORT}` }))).toBeNull();
  });

  it("refuses foreign origins, userinfo tricks, cross-site fetches and a missing client header", () => {
    expect(checkLocalRequest(post({ origin: `http://evil.com:${PORT}` }))).not.toBeNull();
    expect(checkLocalRequest(post({ origin: `http://127.0.0.1:${PORT}@evil.com` }))).not.toBeNull();
    expect(checkLocalRequest(post({ "sec-fetch-site": "same-site" }))).not.toBeNull();
    expect(checkLocalRequest(post({ "sec-fetch-site": "cross-site" }))).not.toBeNull();
    const noHeader = post({});
    noHeader.delete("x-cellrun-request");
    expect(checkLocalRequest(noHeader)).toBe("Missing client header.");
  });
});
