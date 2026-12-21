import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getLanguageAvailability } from "@/lib/runners/availability";
import { resetToolchainCache } from "@/lib/runners/toolchain";
import { ALL_TOOLS, fakeTools } from "../helpers/fake-toolchain";

const find = (list: Awaited<ReturnType<typeof getLanguageAvailability>>, l: string) => list.find((e) => e.language === l)!;

beforeEach(() => resetToolchainCache());
afterEach(() => vi.restoreAllMocks());

describe("getLanguageAvailability", () => {
  it("reports all eight languages as available with path-free versions", async () => {
    fakeTools(ALL_TOOLS);
    const list = await getLanguageAvailability();
    expect(list.map((e) => e.language)).toEqual(["c", "cpp", "go", "rust", "csharp", "java", "javascript", "typescript"]);
    expect(list.every((e) => e.available)).toBe(true);
    expect(JSON.stringify(list)).not.toMatch(/\/home|secret|\.dotnet|Ubuntu/);
    expect(find(list, "csharp").versionLabel).toBe("10.0.100");
  });

  it("requires both javac and java: a JRE alone is unavailable", async () => {
    fakeTools({ ...ALL_TOOLS, javac: null });
    expect(find(await getLanguageAvailability(), "java")).toEqual({ language: "java", available: false, missingTools: ["javac"] });
  });

  it("treats a .NET runtime without any SDK as unavailable", async () => {
    fakeTools({ ...ALL_TOOLS, dotnet: "" });
    expect(find(await getLanguageAvailability(), "csharp")).toMatchObject({ available: false, missingTools: ["dotnet SDK"] });
  });

  it("rejects old Node for TypeScript but keeps JavaScript", async () => {
    fakeTools({ ...ALL_TOOLS, node: "v20.11.0" });
    const list = await getLanguageAvailability();
    expect(find(list, "javascript").available).toBe(true);
    expect(find(list, "typescript")).toMatchObject({ available: false });
    expect(find(list, "typescript").missingTools?.[0]).toMatch(/22\.18/);
  });

  it("marks everything missing when no tool exists", async () => {
    fakeTools({});
    const list = await getLanguageAvailability();
    expect(list.every((e) => !e.available)).toBe(true);
    expect(find(list, "rust").missingTools).toEqual(["rustc"]);
    expect(find(list, "java").missingTools).toEqual(["javac", "java"]);
  });

  it("re-probes after refresh so a newly installed tool is seen", async () => {
    fakeTools({ ...ALL_TOOLS, rustc: null });
    expect(find(await getLanguageAvailability(), "rust").available).toBe(false);
    fakeTools(ALL_TOOLS);
    expect(find(await getLanguageAvailability({ refresh: true }), "rust").available).toBe(true);
  });

  it("scrubs a path-looking version output down to a version token", async () => {
    fakeTools({ ...ALL_TOOLS, go: "go version go1.29.0 /home/anton/sdk/go" });
    expect(JSON.stringify(find(await getLanguageAvailability(), "go"))).not.toContain("/home");
  });
});
