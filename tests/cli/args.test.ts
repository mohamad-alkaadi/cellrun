import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseArgs, parsePort, resolveWorkspace } from "../../bin/lib/args.mjs";

describe("parseArgs", () => {
  it("defaults to auto port, opening the browser and the home workspace", () => {
    expect(parseArgs([])).toEqual({ dir: undefined, port: undefined, open: true, help: false, version: false });
  });

  it("reads flags, inline values and one positional folder", () => {
    expect(parseArgs(["--dir", "./notes", "--port", "3456", "--no-open"])).toMatchObject({ dir: "./notes", port: 3456, open: false });
    expect(parseArgs(["--dir=./a b", "--port=8080"])).toMatchObject({ dir: "./a b", port: 8080 });
    expect(parseArgs(["."]).dir).toBe(".");
    expect(parseArgs(["-h"]).help).toBe(true);
    expect(parseArgs(["--version"]).version).toBe(true);
  });

  it("rejects unknown flags, missing values, bad ports and two folders", () => {
    expect(() => parseArgs(["--nope"])).toThrow(/Unknown option/);
    expect(() => parseArgs(["--dir"])).toThrow(/needs a value/);
    expect(() => parseArgs(["--port", "--no-open"])).toThrow(/needs a value/);
    expect(() => parseArgs(["a", "b"])).toThrow(/Only one folder/);
    expect(() => parseArgs(["--dir", "a", "b"])).toThrow(/Only one folder/);
    for (const bad of ["0", "65536", "-1", "abc", "1.5", ""]) expect(() => parsePort(bad)).toThrow(/Invalid port/);
  });
});

describe("resolveWorkspace", () => {
  it("resolves against the caller's directory, so `cellrun .` targets where you typed it", () => {
    const cwd = path.resolve("/work/project");
    expect(resolveWorkspace(".", cwd, "/home/u")).toBe(cwd);
    expect(resolveWorkspace("./notes", cwd, "/home/u")).toBe(path.join(cwd, "notes"));
    expect(path.isAbsolute(resolveWorkspace("rel", cwd, "/home/u"))).toBe(true);
  });

  it("defaults to ~/CellRun and keeps absolute paths", () => {
    expect(resolveWorkspace(undefined, "/anywhere", path.resolve("/home/u"))).toBe(path.join(path.resolve("/home/u"), "CellRun"));
    expect(resolveWorkspace(path.resolve("/abs/ws"), "/anywhere", "/home/u")).toBe(path.resolve("/abs/ws"));
  });
});
