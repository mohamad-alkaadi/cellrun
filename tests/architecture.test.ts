import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { longestBlock } from "./helpers/line-limit";

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const files = walk("src").filter((f) => /\.(ts|tsx)$/.test(f));
const read = (f: string) => readFileSync(f, "utf8");

describe("CLAUDE.md architecture rules", () => {
  it("never uses useEffect", () => {
    expect(files.filter((f) => /useEffect/.test(read(f)))).toEqual([]);
  });

  it("never uses inline styles or dangerouslySetInnerHTML", () => {
    expect(files.filter((f) => /\sstyle=\{|dangerouslySetInnerHTML|innerHTML/.test(read(f)))).toEqual([]);
  });

  it("keeps src/lib free of React imports", () => {
    const lib = files.filter((f) => f.startsWith(join("src", "lib")));
    expect(lib.filter((f) => /from "react|from 'react/.test(read(f)))).toEqual([]);
  });

  it("keeps every lib function at 25 lines or fewer", () => {
    const lib = files.filter((f) => f.startsWith(join("src", "lib")));
    const offenders = lib.filter((f) => longestBlock(read(f)) > 25);
    expect(offenders).toEqual([]);
  });

  it("defines at most one exported component per component file", () => {
    const comps = files.filter((f) => f.startsWith(join("src", "components")));
    const bad = comps.filter((f) => (read(f).match(/^export default function/gm) ?? []).length !== 1);
    expect(bad).toEqual([]);
  });
});
