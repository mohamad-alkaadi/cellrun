import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { StorageError } from "@/lib/storage/errors";
import { createProject, deleteProject, listProjects, loadProject, renameProject, saveProject } from "@/lib/storage/store";
import { workspaceRoot } from "@/lib/storage/workspace";
import { NB, sleep, useTempWorkspace } from "./helpers";

const ws = useTempWorkspace();
const code = async (p: Promise<unknown>) => (await p.then(() => null, (e: StorageError) => e))?.code;

describe("workspace root", () => {
  it("uses CELLRUN_WORKSPACE, resolved, and otherwise ~/CellRun (never cwd)", () => {
    expect(workspaceRoot()).toBe(ws.root());
    delete process.env.CELLRUN_WORKSPACE;
    expect(workspaceRoot()).toMatch(/CellRun$/);
    expect(path.isAbsolute(workspaceRoot())).toBe(true);
    expect(workspaceRoot().startsWith(process.cwd())).toBe(false);
  });

  it("creates the folder lazily with mode 0700 on POSIX", async () => {
    await expect(stat(ws.root())).rejects.toThrow();
    await listProjects();
    const info = await stat(ws.root());
    expect(info.isDirectory()).toBe(true);
    if (process.platform !== "win32") expect(info.mode & 0o777).toBe(0o700);
  });
});

describe("CRUD", () => {
  it("creates id-named files with the title only inside the JSON", async () => {
    const { meta } = await createProject('a:b*c?d<e>f|g "CON"', NB);
    expect(meta.id).toMatch(/^nb-[0-9a-f-]{36}$/);
    expect(meta.revision).toBe(1);
    expect(await readdir(ws.root())).toEqual([`${meta.id}.cellrun.json`]);
    const raw = JSON.parse(await readFile(path.join(ws.root(), `${meta.id}.cellrun.json`), "utf8"));
    expect(raw.title).toBe('a:b*c?d<e>f|g "CON"');
    if (process.platform !== "win32") expect((await stat(path.join(ws.root(), `${meta.id}.cellrun.json`))).mode & 0o777).toBe(0o600);
  });

  it("loads, saves with revision + 1, renames and deletes", async () => {
    const { meta } = await createProject("One", NB);
    const saved = await saveProject(meta.id, { ...NB, cells: [] }, { expectedRevision: 1 });
    expect(saved.meta).toMatchObject({ revision: 2, cellCount: 0, title: "One" });
    const renamed = await renameProject(meta.id, " Two ", { expectedRevision: 2 });
    expect(renamed.meta).toMatchObject({ revision: 3, title: "Two" });
    expect((await loadProject(meta.id)).notebook.cells).toEqual([]);
    await deleteProject(meta.id);
    expect(await code(loadProject(meta.id))).toBe("not_found");
    expect(await code(deleteProject(meta.id))).toBe("not_found");
  });

  it("lists newest first and survives corrupt files", async () => {
    const a = await createProject("old", NB);
    await sleep(5);
    const b = await createProject("new", NB);
    await writeFile(path.join(ws.root(), "nb-00000000-0000-0000-0000-000000000000.cellrun.json"), "{not json");
    await writeFile(path.join(ws.root(), "notes.txt"), "ignored");
    const list = await listProjects();
    expect(list.projects.map((p) => p.id)).toEqual([b.meta.id, a.meta.id]);
    expect(list.skipped).toBe(1);
  });

  it("rejects invalid titles", async () => {
    expect(await code(createProject("   ", NB))).toBe("invalid");
    expect(await code(createProject("x".repeat(101), NB))).toBe("invalid");
    expect(await code(createProject("bad\u0000title", NB))).toBe("invalid");
  });
});

describe("optimistic concurrency", () => {
  it("returns a conflict with the disk revision unless overwrite is true", async () => {
    const { meta } = await createProject("T", NB);
    await saveProject(meta.id, NB, { expectedRevision: 1 });
    const error = await saveProject(meta.id, NB, { expectedRevision: 1 }).catch((e: StorageError) => e);
    expect(error).toBeInstanceOf(StorageError);
    expect((error as StorageError).code).toBe("conflict");
    expect((error as StorageError).detail?.revision).toBe(2);
    const forced = await saveProject(meta.id, NB, { expectedRevision: 1, overwrite: true });
    expect(forced.meta.revision).toBe(3);
    expect(await code(renameProject(meta.id, "N", { expectedRevision: 1 }))).toBe("conflict");
  });

  it("lets exactly one of two simultaneous saves win", async () => {
    const { meta } = await createProject("T", NB);
    const results = await Promise.allSettled([
      saveProject(meta.id, NB, { expectedRevision: 1 }),
      saveProject(meta.id, NB, { expectedRevision: 1 }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await loadProject(meta.id)).meta.revision).toBe(2);
  });
});
