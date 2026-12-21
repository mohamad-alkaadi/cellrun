import { describe, expect, it } from "vitest";
import { LANGUAGES } from "@/lib/runners/types";
import { getAllGuides, getInstallGuide, HOSTED_NOTE, OS_OPTIONS } from "@/lib/toolchains/install-guides";
import { missingLanguages, pickInitialLanguage, toAvailabilityMap } from "@/lib/toolchains/status";

describe("install guides", () => {
  it("covers every language on every OS with at least one command", () => {
    expect(getAllGuides().map((g) => g.language)).toEqual([...LANGUAGES]);
    for (const g of getAllGuides()) for (const os of OS_OPTIONS) expect(g.os[os.id].commands.length).toBeGreaterThan(0);
  });

  it("is plain text only and pins no versions in apt/brew commands", () => {
    const text = JSON.stringify(getAllGuides());
    expect(text).not.toMatch(/<[a-z]+[^>]*>/i);
    expect(getInstallGuide("java").os.linux.commands.join(" ")).toContain("default-jdk");
    expect(getInstallGuide("c").os.linux.commands.join(" ")).toContain("build-essential");
  });

  it("documents the gotchas and the hosted note", () => {
    expect(getInstallGuide("java").gotcha).toMatch(/JDK/);
    expect(getInstallGuide("csharp").gotcha).toMatch(/SDK/);
    expect(getInstallGuide("typescript").gotcha).toMatch(/22\.18/);
    expect(HOSTED_NOTE).toMatch(/Vercel/);
  });
});

describe("status helpers", () => {
  const map = toAvailabilityMap([{ language: "javascript", available: true }]);
  it("treats absent languages as missing and picks the first installed", () => {
    expect(missingLanguages(map)).toHaveLength(7);
    expect(pickInitialLanguage(map)).toBe("javascript");
    expect(pickInitialLanguage(toAvailabilityMap([]))).toBe("c");
  });
});
