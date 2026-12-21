import { homedir } from "node:os";
import { join } from "node:path";
import type { LanguageAvailability } from "./availability-types";
import { cachedProbe, resetToolchainCache, runProbe } from "./toolchain";
import { parseNodeVersion, safeVersionLabel, stripsTypesByDefault } from "./toolchain-parse";
import { LANGUAGES, type Language } from "./types";

const TS_NODE_NEEDED = "node 22.18+ (or 23.6+)";
const NO_ENV: Record<string, string> = {};
const GO_ENV = { GOTOOLCHAIN: "local", GOENV: "off", HOME: "/nonexistent" };
const DOTNET_ENV = { DOTNET_NOLOGO: "1", DOTNET_CLI_TELEMETRY_OPTOUT: "1" };

function rustEnv(): Record<string, string> {
  return {
    RUSTUP_HOME: process.env.RUSTUP_HOME ?? join(homedir(), ".rustup"),
    CARGO_HOME: process.env.CARGO_HOME ?? join(homedir(), ".cargo"),
  };
}

/** Probes one tool; resolves to a path-free version label or undefined when unusable. */
function probeTool(command: string, args: string[], env: Record<string, string>): Promise<string | undefined> {
  return cachedProbe(`avail-${command}-${args.join(" ")}`, async () => {
    const out = await runProbe(command, args, env);
    return out === undefined ? undefined : safeVersionLabel(out);
  });
}

async function probeDotnet(): Promise<string | undefined> {
  return cachedProbe("avail-dotnet-sdk", async () => {
    const out = await runProbe("dotnet", ["--list-sdks"], DOTNET_ENV);
    const sdk = out ? /^\s*(\d+\.\d+\.\d+\S*)/m.exec(out) : null;
    return sdk ? safeVersionLabel(sdk[1]) : undefined;
  });
}

async function probeTypescript(): Promise<LanguageAvailability> {
  const out = await cachedProbe("avail-node-raw", () => runProbe("node", ["--version"], NO_ENV));
  const node = out ? parseNodeVersion(out) : undefined;
  if (!node) return { language: "typescript", available: false, missingTools: ["node"] };
  if (!stripsTypesByDefault(node)) return { language: "typescript", available: false, missingTools: [TS_NODE_NEEDED] };
  return { language: "typescript", available: true, versionLabel: node.label };
}

async function probeJava(): Promise<LanguageAvailability> {
  const [javac, java] = await Promise.all([
    probeTool("javac", ["-J-XX:-UsePerfData", "-version"], NO_ENV),
    probeTool("java", ["-XX:-UsePerfData", "-version"], NO_ENV),
  ]);
  const missing = [javac ? "" : "javac", java ? "" : "java"].filter(Boolean);
  if (missing.length) return { language: "java", available: false, missingTools: missing };
  return { language: "java", available: true, versionLabel: javac };
}

/** Wraps a single-tool probe into an availability entry. */
async function single(language: Language, tool: string, run: () => Promise<string | undefined>): Promise<LanguageAvailability> {
  const version = await run();
  return version ? { language, available: true, versionLabel: version } : { language, available: false, missingTools: [tool] };
}

const PROBES: Record<Language, () => Promise<LanguageAvailability>> = {
  c: () => single("c", "gcc", () => probeTool("gcc", ["--version"], NO_ENV)),
  cpp: () => single("cpp", "g++", () => probeTool("g++", ["--version"], NO_ENV)),
  go: () => single("go", "go", () => probeTool("go", ["version"], GO_ENV)),
  rust: () => single("rust", "rustc", () => probeTool("rustc", ["--version"], rustEnv())),
  csharp: () => single("csharp", "dotnet SDK", probeDotnet),
  java: probeJava,
  javascript: () => single("javascript", "node", () => probeTool("node", ["--version"], NO_ENV)),
  typescript: probeTypescript,
};

/**
 * Probes every language's required tools and returns a path-free report.
 * @param options - `refresh: true` clears cached probe results first.
 * @returns One allowlisted entry per language, in LANGUAGES order.
 */
export async function getLanguageAvailability(options: { refresh?: boolean } = {}): Promise<LanguageAvailability[]> {
  if (options.refresh) resetToolchainCache();
  return Promise.all(LANGUAGES.map((language) => PROBES[language]()));
}
