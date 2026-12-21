import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { describe, expect, it } from "vitest";
import { spawnLimited, withTempDir } from "@/lib/runners/sandbox";

describe("withTempDir", () => {
  it("removes the directory after success and after failure", async () => {
    let seen = "";
    await withTempDir(async (dir) => { seen = dir; expect(existsSync(dir)).toBe(true); });
    expect(existsSync(seen)).toBe(false);
    await expect(withTempDir(async (dir) => { seen = dir; throw new Error("x"); })).rejects.toThrow();
    expect(existsSync(seen)).toBe(false);
  });
});

describe("spawnLimited", () => {
  it("passes arguments verbatim without a shell", async () => {
    const r = await spawnLimited("node", ["-e", "console.log(process.argv[1])", "$(echo hacked); ls"], { cwd: tmpdir(), timeoutMs: 5000 });
    expect(r.stdout.trim()).toBe("$(echo hacked); ls");
  });

  it("kills a process that exceeds the timeout", async () => {
    const r = await spawnLimited("node", ["-e", "while(true){}"], { cwd: tmpdir(), timeoutMs: 300 });
    expect(r.timedOut).toBe(true);
  });

  it("reports a missing executable", async () => {
    const r = await spawnLimited("definitely-not-a-tool", [], { cwd: tmpdir(), timeoutMs: 1000 });
    expect(r.missingTool).toBe(true);
  });

  it("does not leak the parent environment", async () => {
    process.env.CELLRUN_SECRET = "s3cret";
    const r = await spawnLimited("node", ["-e", "console.log(process.env.CELLRUN_SECRET ?? 'none')"], { cwd: tmpdir(), timeoutMs: 5000 });
    expect(r.stdout.trim()).toBe("none");
  });

  it("caps runaway output", async () => {
    const r = await spawnLimited("node", ["-e", "while(true) process.stdout.write('x'.repeat(65536))"], { cwd: tmpdir(), timeoutMs: 10000 });
    expect(r.stdout.length).toBeLessThan(1_100_000);
    expect(r.stdout).toContain("[output truncated]");
  }, 30000);
});
