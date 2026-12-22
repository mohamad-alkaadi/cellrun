import { describe, expect, it } from "vitest";
import { complete, rankCandidates, uniqueCandidates, collectCandidates, MAX_SUGGESTIONS } from "@/lib/autocomplete/complete";
import { fuzzyScore } from "@/lib/autocomplete/match";
import { LANGUAGES } from "@/lib/runners/types";

describe("fuzzyScore", () => {
  it("matches subsequences case-insensitively", () => {
    expect(fuzzyScore("prn", "printf")).not.toBeNull();
    expect(fuzzyScore("PRN", "printf")).not.toBeNull();
    expect(fuzzyScore("xyz", "printf")).toBeNull();
    expect(fuzzyScore("", "anything")).toBe(0);
  });

  it("prefers prefixes and word boundaries over scattered matches", () => {
    expect(fuzzyScore("pri", "printf")!).toBeGreaterThan(fuzzyScore("pri", "sprintf")!);
    expect(fuzzyScore("gb", "getBuffer")!).toBeGreaterThan(fuzzyScore("gb", "garbage")!);
  });
});

describe("complete", () => {
  it("suggests printf for prn in C", () => {
    expect(complete("prn", [""], "c").map((c) => c.label)).toContain("printf");
  });

  it("deduplicates labels, keeping the strongest origin", () => {
    const out = uniqueCandidates([
      { label: "x", kind: "keyword", origin: "keyword" },
      { label: "x", kind: "variable", origin: "cell" },
    ]);
    expect(out).toEqual([{ label: "x", kind: "variable", origin: "cell" }]);
  });

  it("caps the list for huge notebooks", () => {
    const big = Array.from({ length: 300 }, (_, i) => `int item${i} = ${i};`);
    const out = complete("item", [big.join("\n")], "c");
    expect(out.length).toBe(MAX_SUGGESTIONS);
  });

  it("ranks cell symbols above stdlib for the same query", () => {
    const out = rankCandidates("pri", collectCandidates(["int primes = 1;"], "c"));
    expect(out[0].label).toBe("primes");
  });

  it.each(LANGUAGES)("offers keywords and stdlib for %s", (language) => {
    const labels = complete("r", [""], language).map((c) => c.label);
    expect(labels.length).toBeGreaterThan(0);
  });
});
