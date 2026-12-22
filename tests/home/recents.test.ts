import { describe, expect, it } from "vitest";
import { filterProjects, formatUpdated, safeFileName, titleFromFileName } from "@/lib/home/recents";
import type { ProjectMeta } from "@/lib/storage/types";

const meta = (title: string, language: ProjectMeta["language"]): ProjectMeta =>
  ({ id: `nb-${title}`, title, language, cellCount: 1, revision: 1, updatedAt: "2026-01-02T03:04:00.000Z" });
const LIST = [meta("Sorting demo", "go"), meta("Parser", "rust"), meta("Notes", "cpp")];

describe("filterProjects", () => {
  it("matches titles and language names case-insensitively", () => {
    expect(filterProjects(LIST, "SORT").map((p) => p.title)).toEqual(["Sorting demo"]);
    expect(filterProjects(LIST, "rust").map((p) => p.title)).toEqual(["Parser"]);
    expect(filterProjects(LIST, "c++").map((p) => p.title)).toEqual(["Notes"]);
  });
  it("returns everything for a blank query and nothing for no match", () => {
    expect(filterProjects(LIST, "  ")).toHaveLength(3);
    expect(filterProjects(LIST, "zzz")).toEqual([]);
  });
});

describe("names", () => {
  it("derives titles from file names", () => {
    expect(titleFromFileName("my-nb.json")).toBe("my-nb");
    expect(titleFromFileName("a.cellrun.json")).toBe("a");
    expect(titleFromFileName(".json")).toBe("Imported notebook");
    expect(titleFromFileName("x".repeat(300) + ".json")).toHaveLength(100);
  });
  it("makes download names safe on every OS", () => {
    expect(safeFileName('a:b*c?"d"<e>|f/g\\h')).toBe("a_b_c__d__e__f_g_h");
    expect(safeFileName("CON")).toBe("notebook");
    expect(safeFileName("nul")).toBe("notebook");
    expect(safeFileName("name. ")).toBe("name");
    expect(safeFileName("")).toBe("notebook");
  });
  it("formats dates deterministically and tolerates bad input", () => {
    expect(formatUpdated("2026-01-02T03:04:00.000Z")).toMatch(/2026/);
    expect(formatUpdated("nope")).toBe("");
  });
});
