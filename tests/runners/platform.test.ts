import os from "node:os";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GO_PROBE_ENV } from "@/lib/runners/toolchain";
import { isTrustedDir, killProcessTree, outputName, platformEnv, taskkillArgs, type TaskkillLauncher } from "@/lib/runners/platform";

const PLATFORMS: NodeJS.Platform[] = ["win32", "darwin", "linux"];
afterEach(() => vi.restoreAllMocks());

describe("outputName", () => {
  it("uses .exe only on win32", () => {
    expect(PLATFORMS.map((p) => outputName(p))).toEqual(["main.exe", "main.out", "main.out"]);
  });
});

describe("killProcessTree", () => {
  const fakeLauncher = () => {
    const killer = { on: vi.fn(), unref: vi.fn() };
    const launch = vi.fn(() => killer) as unknown as TaskkillLauncher & ReturnType<typeof vi.fn>;
    return { launch, killer };
  };

  it("runs taskkill /T /F with an argument array and no shell on win32", () => {
    const { launch, killer } = fakeLauncher();
    const signal = vi.fn();
    killProcessTree(4242, "win32", launch, signal);
    expect(launch).toHaveBeenCalledWith("taskkill", ["/pid", "4242", "/T", "/F"], { stdio: "ignore", windowsHide: true, shell: false });
    expect(taskkillArgs(4242)).toEqual(["/pid", "4242", "/T", "/F"]);
    expect(killer.unref).toHaveBeenCalled();
    expect(signal).not.toHaveBeenCalled();
  });

  it.each(["darwin", "linux"] as const)("signals the whole process group on %s", (platform) => {
    const { launch } = fakeLauncher();
    const signal = vi.fn();
    killProcessTree(4242, platform, launch, signal);
    expect(signal).toHaveBeenCalledWith(-4242, "SIGKILL");
    expect(launch).not.toHaveBeenCalled();
  });

  it("ignores a missing pid and swallows errors from a vanished process", () => {
    const { launch } = fakeLauncher();
    killProcessTree(undefined, "win32", launch, vi.fn());
    expect(launch).not.toHaveBeenCalled();
    expect(() => killProcessTree(1, "linux", launch, () => { throw new Error("ESRCH"); })).not.toThrow();
    expect(() => killProcessTree(1, "win32", (() => { throw new Error("ENOENT"); }) as unknown as TaskkillLauncher, vi.fn())).not.toThrow();
  });
});

describe("isTrustedDir (Go cache)", () => {
  const dir = (over: Partial<{ isDirectory: () => boolean; uid: number; mode: number }> = {}) => ({ isDirectory: () => true, uid: 1000, mode: 0o40700, ...over });

  it("checks owner and 0700 on POSIX", () => {
    for (const p of ["darwin", "linux"] as const) {
      expect(isTrustedDir(dir(), p, 1000)).toBe(true);
      expect(isTrustedDir(dir({ mode: 0o40755 }), p, 1000)).toBe(false);
      expect(isTrustedDir(dir({ uid: 0 }), p, 1000)).toBe(false);
    }
  });

  it("skips mode bits and uid on win32 but still refuses non-directories (symlinks never look like directories under lstat)", () => {
    expect(isTrustedDir(dir({ mode: 0o40777, uid: 0 }), "win32", undefined)).toBe(true);
    expect(isTrustedDir(dir({ isDirectory: () => false }), "win32", undefined)).toBe(false);
    expect(isTrustedDir(dir({ isDirectory: () => false }), "linux", 1000)).toBe(false);
  });
});

describe("platformEnv and the Go probe", () => {
  it("adds Windows essentials only on win32", () => {
    expect(platformEnv("D:\\run", "linux")).toEqual({});
    expect(platformEnv("/run", "darwin")).toEqual({});
    expect(platformEnv("D:\\run", "win32")).toMatchObject({ TEMP: "D:\\run", TMP: "D:\\run", USERPROFILE: "D:\\run" });
  });

  it("keeps the Go version probe off real profiles on every OS without a POSIX-only path", () => {
    expect(GO_PROBE_ENV).toMatchObject({ GOTOOLCHAIN: "local", GOENV: "off", HOME: os.devNull, USERPROFILE: os.devNull, APPDATA: os.devNull });
    expect(JSON.stringify(GO_PROBE_ENV)).not.toContain("/nonexistent");
  });
});
