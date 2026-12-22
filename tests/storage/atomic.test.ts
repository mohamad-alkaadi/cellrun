import { readdir } from "node:fs/promises";
import { describe, expect, it, vi } from "vitest";
import { StorageError } from "@/lib/storage/errors";
import { fsOps } from "@/lib/storage/fs-ops";
import { createProject, loadProject, saveProject } from "@/lib/storage/store";
import { NB, useTempWorkspace } from "./helpers";

const ws = useTempWorkspace();
const errno = (code: string) => Object.assign(new Error(`${code}: secret ${ws.root()}`), { code });
const NEXT = { ...NB, cells: [{ id: "n", type: "code" as const, source: "new" }] };

async function expectIntact(id: string) {
  expect((await loadProject(id)).notebook).toEqual(NB);
  expect((await readdir(ws.root())).filter((n) => n.endsWith(".tmp"))).toEqual([]);
}

describe("atomic writes", () => {
  it("leaves the previous file intact and no .tmp when the rename fails", async () => {
    const { meta } = await createProject("T", NB);
    vi.spyOn(fsOps, "rename").mockRejectedValueOnce(errno("EIO"));
    await expect(saveProject(meta.id, NEXT, { expectedRevision: 1 })).rejects.toBeInstanceOf(StorageError);
    await expectIntact(meta.id);
  });

  it("leaves the previous file intact when the temp file cannot be written", async () => {
    const { meta } = await createProject("T", NB);
    const realOpen = fsOps.open;
    vi.spyOn(fsOps, "open").mockImplementationOnce(async (...args: Parameters<typeof realOpen>) => {
      const handle = await realOpen(...args);
      vi.spyOn(handle, "writeFile").mockRejectedValueOnce(errno("EIO"));
      return handle;
    });
    await expect(saveProject(meta.id, NEXT, { expectedRevision: 1 })).rejects.toBeInstanceOf(StorageError);
    await expectIntact(meta.id);
  });

  for (const code of ["EBUSY", "EPERM", "EACCES"]) {
    it(`retries rename on ${code} and then succeeds`, async () => {
      const { meta } = await createProject("T", NB);
      const spy = vi.spyOn(fsOps, "rename").mockRejectedValueOnce(errno(code)).mockRejectedValueOnce(errno(code));
      const saved = await saveProject(meta.id, NEXT, { expectedRevision: 1 });
      expect(saved.meta.revision).toBe(2);
      expect(spy).toHaveBeenCalledTimes(3);
      expect((await loadProject(meta.id)).notebook).toEqual(NEXT);
    });
  }

  it("gives up after a bounded number of retries and keeps the old file", async () => {
    const { meta } = await createProject("T", NB);
    const spy = vi.spyOn(fsOps, "rename").mockRejectedValue(errno("EBUSY"));
    await expect(saveProject(meta.id, NEXT, { expectedRevision: 1 })).rejects.toBeInstanceOf(StorageError);
    expect(spy).toHaveBeenCalledTimes(6);
    spy.mockRestore();
    await expectIntact(meta.id);
  });

  it("fsyncs the temp file and (on POSIX) the parent directory", async () => {
    const syncs: string[] = [];
    const realOpen = fsOps.open;
    vi.spyOn(fsOps, "open").mockImplementation(async (...args: Parameters<typeof realOpen>) => {
      const handle = await realOpen(...args);
      const sync = handle.sync.bind(handle);
      vi.spyOn(handle, "sync").mockImplementation(async () => { syncs.push(String(args[1])); return sync(); });
      return handle;
    });
    await createProject("T", NB);
    expect(syncs).toEqual(process.platform === "win32" ? ["wx"] : ["wx", "r"]);
  });
});

describe("scrubbed disk errors", () => {
  const cases: [string, string, string][] = [["ENOSPC", "disk_full", "disk is full"], ["EROFS", "read_only", "read-only"], ["EACCES", "denied", "Permission denied"]];
  for (const [errCode, expected, text] of cases) {
    it(`maps ${errCode} to ${expected} without leaking paths`, async () => {
      const { meta } = await createProject("T", NB);
      vi.spyOn(fsOps, "open").mockRejectedValueOnce(errno(errCode));
      const error = await saveProject(meta.id, NEXT, { expectedRevision: 1 }).catch((e: StorageError) => e);
      expect(error).toBeInstanceOf(StorageError);
      expect((error as StorageError).code).toBe(expected);
      expect((error as StorageError).message).toContain(text);
      expect((error as StorageError).message).not.toContain(ws.root());
      expect((error as StorageError).message).not.toContain("secret");
      await expectIntact(meta.id);
    });
  }
});
