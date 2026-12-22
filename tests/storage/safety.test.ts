import { mkdir, readdir, symlink, utimes, writeFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { StorageError } from "@/lib/storage/errors";
import { notebookPath } from "@/lib/storage/ids";
import { createProject, deleteProject, listProjects, loadProject } from "@/lib/storage/store";
import { ensureWorkspace } from "@/lib/storage/workspace";
import { NB, useTempWorkspace } from "./helpers";

const ws = useTempWorkspace();
const code = async (p: Promise<unknown>) => (await p.then(() => null, (e: StorageError) => e))?.code;
const posix = process.platform === "win32" ? it.skip : it;

describe("path safety", () => {
  it("rejects traversal and malformed ids, including encoded variants", async () => {
    const bad = ["../x", "..", "nb-../../etc/passwd", "a/b", "a\\b", "%2e%2e%2f", "nb-%2e%2e", "nb-" + "0".repeat(8), "", "NB-00000000-0000-0000-0000-000000000000"];
    for (const id of bad) expect(await code(loadProject(id))).toBe("not_found");
    for (const id of bad) expect(() => notebookPath(ws.root(), id)).toThrow(StorageError);
    expect(await code(deleteProject("../../etc/passwd"))).toBe("not_found");
  });

  it("keeps the resolved path directly inside the workspace", () => {
    const file = notebookPath(ws.root(), "nb-00000000-0000-0000-0000-000000000000");
    expect(path.dirname(file)).toBe(ws.root());
  });

  posix("rejects a symlinked notebook file for load and delete, and skips it in the list", async () => {
    const real = await createProject("real", NB);
    const id = "nb-11111111-1111-1111-1111-111111111111";
    await symlink(path.join(ws.root(), `${real.meta.id}.cellrun.json`), path.join(ws.root(), `${id}.cellrun.json`));
    expect(await code(loadProject(id))).toBe("unsafe");
    expect(await code(deleteProject(id))).toBe("unsafe");
    expect((await listProjects()).skipped).toBe(1);
  });

  posix("rejects a symlinked workspace folder but accepts symlinked parents", async () => {
    await mkdir(path.join(ws.dir(), "real-target"));
    await symlink(path.join(ws.dir(), "real-target"), ws.root());
    expect(await code(ensureWorkspace())).toBe("unsafe");
  });

  posix("works when an ancestor of the workspace is a symlink (like /var on macOS)", async () => {
    await mkdir(path.join(ws.dir(), "real-parent"));
    await symlink(path.join(ws.dir(), "real-parent"), path.join(ws.dir(), "link-parent"));
    process.env.CELLRUN_WORKSPACE = path.join(ws.dir(), "link-parent", "ws");
    const { meta } = await createProject("ok", NB);
    expect((await loadProject(meta.id)).meta.title).toBe("ok");
  });

  it("refuses a workspace path that is a regular file", async () => {
    await writeFile(ws.root(), "x");
    expect(await code(ensureWorkspace())).toBe("io");
  });
});

describe("stale temp files", () => {
  it("sweeps old .tmp files on list and keeps fresh ones", async () => {
    await createProject("x", NB);
    const oldTmp = path.join(ws.root(), `.nb-aaaa.${"a".repeat(16)}.tmp`);
    const freshTmp = path.join(ws.root(), `.nb-bbbb.${"b".repeat(16)}.tmp`);
    await writeFile(oldTmp, "partial");
    await writeFile(freshTmp, "partial");
    const old = new Date(Date.now() - 10 * 60_000);
    await utimes(oldTmp, old, old);
    await listProjects();
    const names = await readdir(ws.root());
    expect(names).toContain(path.basename(freshTmp));
    expect(names).not.toContain(path.basename(oldTmp));
  });
});
