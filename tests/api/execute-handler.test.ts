import { describe, expect, it } from "vitest";
import { handleExecute } from "@/lib/api/execute-handler";

function req(body: unknown, headers: Record<string, string> = {}, raw?: string): Request {
  return new Request("http://localhost:3000/api/execute", {
    method: "POST",
    headers: { host: "localhost:3000", "content-type": "application/json", "x-cellrun-request": "1", ...headers },
    body: raw ?? JSON.stringify(body),
  });
}

describe("handleExecute", () => {
  it("runs valid code and returns the full result shape", async () => {
    const res = await handleExecute(req({ language: "javascript", cellsUpToN: ["console.log('hi')"] }));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ stdout: "hi\n", stderr: "", exitCode: 0 });
  });

  it("rejects foreign hosts with 403", async () => {
    const res = await handleExecute(req({}, { host: "evil.com" }));
    expect(res.status).toBe(403);
  });

  it("rejects invalid JSON with 400 and oversized bodies with 413", async () => {
    expect((await handleExecute(req(null, {}, "{nope"))).status).toBe(400);
    expect((await handleExecute(req(null, {}, "x".repeat(800_000)))).status).toBe(413);
  });

  it("rejects bad payloads with 400", async () => {
    const res = await handleExecute(req({ language: "python", cellsUpToN: ["x"] }));
    expect(res.status).toBe(400);
  });

  it("scrubs internal paths from error output", async () => {
    const res = await handleExecute(req({ language: "javascript", cellsUpToN: ["throw new Error(process.cwd())"] }));
    const body = await res.json();
    expect(body.stderr).not.toContain("/cellrun-");
    expect(body.stderr).not.toContain(process.cwd());
  });
});
