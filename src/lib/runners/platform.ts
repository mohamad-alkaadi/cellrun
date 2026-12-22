import { spawn } from "node:child_process";

/** Minimal subset of `child_process.spawn` used to run `taskkill`. */
export type TaskkillLauncher = (
  command: string,
  args: string[],
  options: { stdio: "ignore"; windowsHide: true; shell: false },
) => { on: (event: "error", cb: () => void) => unknown; unref: () => void };

/**
 * Name of the compiled program inside a run directory (`.exe` on Windows).
 * @param platform - Node platform id, defaults to the current one.
 * @returns `main.exe` on win32, otherwise `main.out`.
 */
export function outputName(platform: NodeJS.Platform = process.platform): string {
  return platform === "win32" ? "main.exe" : "main.out";
}

/**
 * Argument vector that makes `taskkill` end a process and all of its children.
 * @param pid - Root process id.
 * @returns Arguments for `taskkill` (never joined into a shell string).
 */
export function taskkillArgs(pid: number): string[] {
  return ["/pid", String(pid), "/T", "/F"];
}

/**
 * Kills a child and everything it started: `taskkill /T /F` on Windows, the process group elsewhere.
 * @param pid - Child process id (the child leads its own group on POSIX).
 * @param platform - Node platform id, defaults to the current one.
 * @param launch - Spawn function (injectable for tests).
 * @param signal - `process.kill` equivalent (injectable for tests).
 */
export function killProcessTree(
  pid: number | undefined,
  platform: NodeJS.Platform = process.platform,
  launch: TaskkillLauncher = spawn as unknown as TaskkillLauncher,
  signal: (pid: number, sig: NodeJS.Signals) => unknown = process.kill.bind(process),
): void {
  if (pid === undefined) return;
  try {
    if (platform === "win32") {
      const killer = launch("taskkill", taskkillArgs(pid), { stdio: "ignore", windowsHide: true, shell: false });
      killer.on("error", () => undefined);
      killer.unref();
    } else {
      signal(-pid, "SIGKILL");
    }
  } catch {
    /* process already gone */
  }
}

/**
 * Whether a shared cache directory looks safe to trust.
 * POSIX also needs the current owner and no group/other permission bits; Windows has neither concept.
 * @param info - lstat result (so a symlink is never a directory here).
 * @param platform - Node platform id.
 * @param uid - Current user id, when the platform has one.
 * @returns True when the directory may be used.
 */
export function isTrustedDir(
  info: { isDirectory(): boolean; uid: number; mode: number },
  platform: NodeJS.Platform = process.platform,
  uid: number | undefined = process.getuid?.(),
): boolean {
  if (!info.isDirectory()) return false;
  if (platform === "win32") return true;
  return (uid === undefined || info.uid === uid) && (info.mode & 0o077) === 0;
}

/**
 * Extra environment variables a Windows child needs to start at all (others get none).
 * @param dir - Private run directory used as the profile/temp location.
 * @param platform - Node platform id.
 * @returns Variables to add to the minimal base environment.
 */
export function platformEnv(dir: string, platform: NodeJS.Platform = process.platform): Record<string, string> {
  if (platform !== "win32") return {};
  const systemRoot = process.env.SystemRoot ?? "C:\\Windows";
  return { SystemRoot: systemRoot, TEMP: dir, TMP: dir, USERPROFILE: dir };
}
