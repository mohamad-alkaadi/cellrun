import os from "node:os";
import { spawnLimited, withTempDir } from "./sandbox";
import {
  editionFromRustHelp,
  editionFromRustVersion,
  goDirectiveFromVersion,
  parseJdkVersion,
  parseNodeVersion,
  tfmFromSdkList,
} from "./toolchain-parse";

const PROBE_TIMEOUT_MS = 10000;

/**
 * Environment for `go version`: no toolchain download, no user config file, and every home/profile/config
 * location points at the null device (`/dev/null` or `\\.\nul`). It exists on all platforms but nothing can be created
 * under it, so Go can neither read a real profile nor leave `.config/go/telemetry` files behind.
 */
export const GO_PROBE_ENV: Record<string, string> = {
  GOTOOLCHAIN: "local",
  GOENV: "off",
  HOME: os.devNull,
  USERPROFILE: os.devNull,
  APPDATA: os.devNull,
  LOCALAPPDATA: os.devNull,
};
const cache = new Map<string, Promise<unknown>>();

/** Clears every cached probe result (used by tests). */
export function resetToolchainCache(): void {
  cache.clear();
}

/** Env values may use `{dir}` for the probe's private temp dir. */
function fillDir(env: Record<string, string>, dir: string): Record<string, string> {
  return Object.fromEntries(Object.entries(env).map(([k, v]) => [k, v.split("{dir}").join(dir)]));
}

export async function runProbe(command: string, args: string[], env: Record<string, string>): Promise<string | undefined> {
  const probe = (dir: string) => spawnLimited(command, args, { cwd: dir, timeoutMs: PROBE_TIMEOUT_MS, env: fillDir(env, dir) });
  const proc = await withTempDir(probe);
  if (proc.missingTool || proc.timedOut || proc.exitCode !== 0) return undefined;
  return `${proc.stdout}\n${proc.stderr}`;
}

/**
 * Runs a lazy, cached probe. Only successful results are cached, so a missing tool
 * or transient failure is retried on the next run instead of sticking for the process lifetime.
 * @param key - Cache key.
 * @param probe - Async function returning the value, or undefined on failure.
 * @returns The probed value or undefined.
 */
export async function cachedProbe<T>(key: string, probe: () => Promise<T | undefined>): Promise<T | undefined> {
  const hit = cache.get(key) as Promise<T | undefined> | undefined;
  if (hit) return hit;
  const pending = probe();
  cache.set(key, pending);
  const value = await pending;
  if (value === undefined) cache.delete(key);
  return value;
}

/**
 * Newest edition the installed rustc supports.
 * @param env - Environment so rustup shims can find their toolchain.
 * @returns Edition year, "" to omit --edition (very old rustc), or undefined if rustc is unavailable.
 */
export function detectRustEdition(env: Record<string, string>): Promise<string | undefined> {
  return cachedProbe("rust-edition", async () => {
    const help = await runProbe("rustc", ["--help"], env);
    const fromHelp = help ? editionFromRustHelp(help) : undefined;
    if (fromHelp) return fromHelp;
    const version = await runProbe("rustc", ["--version"], env);
    return version ? editionFromRustVersion(version) : undefined;
  });
}

/**
 * Target framework of the highest installed .NET SDK.
 * @returns For example "net10.0", or undefined to fall back to the SDK's own bundled TFM.
 */
export function detectDotnetTfm(): Promise<string | undefined> {
  return cachedProbe("dotnet-tfm", async () => {
    const out = await runProbe("dotnet", ["--list-sdks"], { DOTNET_NOLOGO: "1", DOTNET_CLI_TELEMETRY_OPTOUT: "1" });
    return out ? tfmFromSdkList(out) : undefined;
  });
}

/**
 * Go language version of the installed toolchain.
 * @returns For example "1.27", or undefined (go.mod then omits the directive).
 */
export function detectGoDirective(): Promise<string | undefined> {
  return cachedProbe("go-directive", async () => {
    const out = await runProbe("go", ["version"], GO_PROBE_ENV);
    return out ? goDirectiveFromVersion(out) : undefined;
  });
}

/**
 * Version of the `node` on PATH (which can differ from the server's own Node).
 * @returns Parsed version, or undefined if node cannot be probed.
 */
export function detectNodeVersion() {
  return cachedProbe("node-version", async () => {
    const out = await runProbe("node", ["--version"], {});
    return out ? parseNodeVersion(out) : undefined;
  });
}

/**
 * Version of the installed JDK compiler or launcher, used only for clear messages.
 * @param tool - `javac` or `java`.
 * @returns Major number and label, or undefined when the tool is missing or unparsable.
 */
export function detectJdkVersion(tool: "javac" | "java") {
  return cachedProbe(`jdk-${tool}`, async () => {
    const flag = tool === "javac" ? "-J-XX:-UsePerfData" : "-XX:-UsePerfData";
    const out = await runProbe(tool, [flag, "-version"], {});
    return out ? parseJdkVersion(out) : undefined;
  });
}
