import { vi } from "vitest";
import * as sandbox from "@/lib/runners/sandbox";

type Reply = string | null;

/** Fakes spawnLimited per command: a string is the output, null means the tool is missing. */
export function fakeTools(table: Record<string, Reply>) {
  return vi.spyOn(sandbox, "spawnLimited").mockImplementation(async (command: string) => {
    const out = table[command];
    const missing = out === undefined || out === null;
    return { stdout: out ?? "", stderr: "", exitCode: missing ? null : 0, timedOut: false, missingTool: missing } as Awaited<ReturnType<typeof sandbox.spawnLimited>>;
  });
}

export const ALL_TOOLS: Record<string, string> = {
  gcc: "gcc (Ubuntu 13.2.0) 13.2.0",
  "g++": "g++ (Ubuntu 13.2.0) 13.2.0",
  go: "go version go1.29.0 linux/amd64",
  rustc: "rustc 1.93.1 (abc 2026-02-11)",
  dotnet: "10.0.100 [/home/secret/.dotnet/sdk]",
  javac: "javac 25.0.5.1",
  java: 'openjdk version "25.0.5.1" 2026-11-17',
  node: "v24.10.0",
};
