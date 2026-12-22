import { describe, expect, it, vi } from "vitest";
import { handleCreate, handleDelete, handleGet, handleList, handleRename, handleSave } from "@/lib/api/projects-handler";
import { fsOps } from "@/lib/storage/fs-ops";
import { NB, useTempWorkspace } from "../storage/helpers";

const ws = useTempWorkspace();
const H = { host: "localhost:3000", "content-type": "application/json", "x-cellrun-request": "1" };
const req = (method: string, body?: unknown, headers: Record<string, string> = H) =>
  new Request("http://localhost:3000/api/projects", { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
const json = async (res: Response) => (await res.json()) as Record<string, any>;
const LEGACY = { version: 1, language: "rust", cells: [{ id: "c1", type: "code", source: "let x = 1;" }] };

async function create(title = "T") {
  const res = await handleCreate(req("POST", { title, language: "go" }));
  return (await json(res)).project as { id: string; revision: number };
}

describe("guards", () => {
  const bad = [
    ["foreign host", { ...H, host: "evil.com" }],
    ["foreign origin", { ...H, origin: "https://evil.com" }],
    ["cross-site fetch", { ...H, "sec-fetch-site": "cross-site" }],
    ["missing client header", { host: H.host, "content-type": H["content-type"] }],
  ] as const;
  for (const [name, headers] of bad) {
    it(`rejects ${name} on every route with 403 and no-store`, async () => {
      const id = "nb-00000000-0000-0000-0000-000000000000";
      const calls = [handleList(req("GET", undefined, headers)), handleCreate(req("POST", { title: "t", language: "c" }, headers)),
        handleGet(req("GET", undefined, headers), id), handleSave(req("PUT", {}, headers), id),
        handleRename(req("PATCH", {}, headers), id), handleDelete(req("DELETE", undefined, headers), id)];
      for (const res of await Promise.all(calls)) {
        expect(res.status).toBe(403);
        expect(res.headers.get("cache-control")).toBe("no-store");
      }
    });
  }

  it("requires a JSON content type on body routes", async () => {
    const res = await handleCreate(req("POST", { title: "t", language: "c" }, { host: H.host, "x-cellrun-request": "1", "content-type": "text/plain" }));
    expect(res.status).toBe(403);
  });
});

describe("create, list, get", () => {
  it("creates an empty notebook (201), lists it and loads it, always no-store", async () => {
    const res = await handleCreate(req("POST", { title: "Hello", language: "c" }));
    expect(res.status).toBe(201);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const { project } = await json(res);
    expect(project).toMatchObject({ title: "Hello", language: "c", cellCount: 1, revision: 1 });
    const list = await json(await handleList(req("GET", undefined, { host: H.host, "x-cellrun-request": "1" })));
    expect(list.projects).toHaveLength(1);
    const got = await handleGet(req("GET", undefined, { host: H.host, "x-cellrun-request": "1" }), project.id);
    expect((await json(got)).notebook.language).toBe("c");
  });

  it("imports a legacy Phase 1–7 export and rejects invalid notebooks", async () => {
    const ok = await handleCreate(req("POST", { title: "Legacy", notebook: LEGACY }));
    expect(ok.status).toBe(201);
    const bad = await handleCreate(req("POST", { title: "x", notebook: { ...LEGACY, extra: 1 } }));
    expect(bad.status).toBe(400);
  });

  it("validates the payload strictly", async () => {
    const cases: unknown[] = [null, [], { title: "t" }, { title: "t", language: "cobol" }, { title: "", language: "c" },
      { title: "t", language: "c", notebook: LEGACY }, { title: "t", language: "c", extra: 1 }, { title: 5, language: "c" }];
    for (const body of cases) expect((await handleCreate(req("POST", body))).status).toBe(400);
    const invalidJson = new Request("http://localhost/api/projects", { method: "POST", headers: H, body: "{nope" });
    expect((await handleCreate(invalidJson)).status).toBe(400);
  });

  it("enforces the body size limit", async () => {
    const big = { title: "t", notebook: { ...LEGACY, cells: [{ id: "a", type: "code", source: "x".repeat(2_100_000) }] } };
    expect((await handleCreate(req("POST", big))).status).toBe(413);
  });

  it("returns 404 for unknown or malformed ids", async () => {
    const get = { host: H.host, "x-cellrun-request": "1" };
    for (const id of ["nb-00000000-0000-0000-0000-000000000000", "../../etc/passwd", "%2e%2e"]) {
      expect((await handleGet(req("GET", undefined, get), id)).status).toBe(404);
    }
  });
});

describe("save, rename, delete", () => {
  it("saves with expectedRevision and answers 409 with the disk revision", async () => {
    const { id } = await create();
    const ok = await handleSave(req("PUT", { expectedRevision: 1, notebook: LEGACY, title: "Renamed" }), id);
    expect((await json(ok)).project).toMatchObject({ revision: 2, title: "Renamed", language: "rust" });
    const stale = await handleSave(req("PUT", { expectedRevision: 1, notebook: LEGACY }), id);
    expect(stale.status).toBe(409);
    expect(await json(stale)).toMatchObject({ code: "conflict", revision: 2 });
    const forced = await handleSave(req("PUT", { expectedRevision: 1, overwrite: true, notebook: LEGACY }), id);
    expect((await json(forced)).project.revision).toBe(3);
  });

  it("rejects invalid save and rename payloads", async () => {
    const { id } = await create();
    const bad: unknown[] = [{ notebook: LEGACY }, { expectedRevision: 0, notebook: LEGACY }, { expectedRevision: 1.5, notebook: LEGACY },
      { expectedRevision: 1, overwrite: "yes", notebook: LEGACY }, { expectedRevision: 1, notebook: { version: 2 } }];
    for (const body of bad) expect((await handleSave(req("PUT", body), id)).status).toBe(400);
    expect((await handleRename(req("PATCH", { title: "x" }), id)).status).toBe(400);
    expect((await handleRename(req("PATCH", { title: "x".repeat(101), expectedRevision: 1 }), id)).status).toBe(400);
  });

  it("renames with revision check and deletes", async () => {
    const { id } = await create();
    const renamed = await handleRename(req("PATCH", { title: "A:B*C?" , expectedRevision: 1 }), id);
    expect((await json(renamed)).project).toMatchObject({ title: "A:B*C?", revision: 2 });
    expect((await handleRename(req("PATCH", { title: "x", expectedRevision: 1 }), id)).status).toBe(409);
    const get = { host: H.host, "x-cellrun-request": "1" };
    expect((await handleDelete(req("DELETE", undefined, get), id)).status).toBe(200);
    expect((await handleGet(req("GET", undefined, get), id)).status).toBe(404);
  });
});

describe("error scrubbing", () => {
  it("maps ENOSPC / EROFS to clean errors without any host path", async () => {
    const { id } = await create();
    for (const [code, status] of [["ENOSPC", 507], ["EROFS", 503]] as const) {
      vi.spyOn(fsOps, "open").mockRejectedValueOnce(Object.assign(new Error(`${code} ${ws.root()} /home/anton /tmp/x`), { code }));
      const res = await handleSave(req("PUT", { expectedRevision: 1, notebook: LEGACY }), id);
      const text = JSON.stringify(await json(res));
      expect(res.status).toBe(status);
      for (const secret of [ws.root(), "/home/anton", "/tmp/x", ws.dir()]) expect(text).not.toContain(secret);
    }
  });

  it("returns a generic 500 for unexpected failures", async () => {
    vi.spyOn(fsOps, "readdir").mockRejectedValue(new Error(`boom ${ws.root()}`));
    const res = await handleList(req("GET", undefined, { host: H.host, "x-cellrun-request": "1" }));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await json(res))).not.toContain(ws.root());
  });
});
