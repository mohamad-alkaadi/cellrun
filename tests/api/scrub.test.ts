import { homedir, tmpdir } from "node:os";
import { describe, expect, it } from "vitest";
import { scrubPaths } from "@/lib/api/scrub";

describe("scrubPaths", () => {
  it("removes temp directory prefixes", () => {
    const text = `${tmpdir()}/cellrun-AbC123/main.c:3:5: error: bad`;
    expect(scrubPaths(text)).toBe("main.c:3:5: error: bad");
  });

  it("replaces the home directory and cwd", () => {
    expect(scrubPaths(`at ${homedir()}/secret/file.js`)).toBe("at ~/secret/file.js");
    expect(scrubPaths(`${process.cwd()}/x`)).not.toContain(process.cwd());
  });

  it("masks other users' home directories", () => {
    expect(scrubPaths("/home/bob/.ssh/id")).toBe("~/.ssh/id");
    expect(scrubPaths("/Users/amy/x")).toBe("~/x");
  });

  it("leaves harmless text untouched", () => {
    expect(scrubPaths("hello world")).toBe("hello world");
  });
});
