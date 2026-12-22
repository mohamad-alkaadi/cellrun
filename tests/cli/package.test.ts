import { readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));

describe("package.json launcher setup", () => {
  it("exposes the cellrun bin and ships only the allowlisted files", () => {
    expect(pkg.bin).toEqual({ cellrun: "./bin/cellrun.mjs" });
    expect(pkg.files).toEqual(["bin/", "dist/standalone/", "README.md", "LICENSE"]);
    expect(pkg.scripts.build).toContain("scripts/prepare-standalone.mjs");
  });

  it("requires the Node version that strips TypeScript types by default", () => {
    expect(pkg.engines.node).toBe(">=22.18.0");
  });

  it("starts the CLI with a node shebang and, on POSIX, the executable bit", () => {
    expect(readFileSync("bin/cellrun.mjs", "utf8").startsWith("#!/usr/bin/env node\n")).toBe(true);
    if (process.platform !== "win32") expect(statSync("bin/cellrun.mjs").mode & 0o111).not.toBe(0);
  });

  it("resolves server.js from the script, never from process.cwd()", () => {
    expect(readFileSync("bin/cellrun.mjs", "utf8")).toContain("import.meta.url");
    expect(readFileSync("bin/cellrun.mjs", "utf8")).not.toContain("process.cwd()");
  });
});
