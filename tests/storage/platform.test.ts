import { mkdir, symlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fsOps } from "@/lib/storage/fs-ops";
import { createProject, loadProject } from "@/lib/storage/store";
import { ensureWorkspace } from "@/lib/storage/workspace";
import { NB, useTempWorkspace } from "./helpers";

const ws = useTempWorkspace();
const realPlatform = process.platform;
const setPlatform = (value: NodeJS.Platform) => Object.defineProperty(process, "platform", { value });
afterEach(() => setPlatform(realPlatform));

describe.each(["win32", "darwin", "linux"] as const)("permissions on %s", (platform) => {
  it("only passes POSIX mode bits off Windows (workspace 0700, files 0600, folder fsync)", async () => {
    setPlatform(platform);
    const mkdirSpy = vi.spyOn(fsOps, "mkdir");
    const openSpy = vi.spyOn(fsOps, "open");
    await createProject("t", NB);
    const posix = platform !== "win32";
    expect(mkdirSpy.mock.calls[0][1]).toEqual(posix ? { recursive: true, mode: 0o700 } : { recursive: true });
    const writes = openSpy.mock.calls.filter(([, flags]) => flags === "wx");
    expect(writes[0][2]).toBe(posix ? 0o600 : undefined);
    expect(openSpy.mock.calls.some(([, flags]) => flags === "r")).toBe(posix);
  });

  it("refuses a workspace that lstat reports as a symlink", async () => {
    setPlatform(platform);
    vi.spyOn(fsOps, "lstat").mockResolvedValue({ isSymbolicLink: () => true, isDirectory: () => false } as never);
    await expect(ensureWorkspace()).rejects.toMatchObject({ code: "unsafe" });
  });

  it("refuses a notebook file that lstat reports as a symlink", async () => {
    const { meta } = await createProject("t", NB);
    setPlatform(platform);
    vi.spyOn(fsOps, "lstat").mockResolvedValue({ isSymbolicLink: () => true, isFile: () => false, isDirectory: () => false } as never);
    await expect(loadProject(meta.id)).rejects.toBeTruthy();
  });
});

describe("real symlinks (any OS that allows them)", () => {
  it.skipIf(realPlatform === "win32")("rejects a symlinked workspace folder", async () => {
    await mkdir(path.join(ws.dir(), "real"));
    await symlink(path.join(ws.dir(), "real"), ws.root());
    await writeFile(path.join(ws.dir(), "marker"), "");
    await expect(ensureWorkspace()).rejects.toMatchObject({ code: "unsafe" });
  });
});
