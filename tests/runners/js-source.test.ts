import { describe, expect, it } from "vitest";
import { buildJsSource } from "@/lib/runners/js-source";
import { maskSource } from "@/lib/runners/mask";

describe("buildJsSource", () => {
  it("hoists imports and import type above code from all cells", () => {
    const out = buildJsSource(["const a = 1;\nimport fs from 'node:fs';", "import type { X } from './x';\nconsole.log(a);"]);
    const lines = out.split("\n");
    expect(lines[0]).toBe("import fs from 'node:fs';");
    expect(lines[1]).toBe("import type { X } from './x';");
    expect(out.indexOf("const a")).toBeGreaterThan(out.indexOf("import type"));
  });

  it("hoists multi-line imports and side-effect imports", () => {
    const out = buildJsSource(["x();\nimport {\n  a,\n  b,\n} from 'm';\nimport 'side';"]);
    expect(out.startsWith("import {\n  a,\n  b,\n} from 'm';\nimport 'side';")).toBe(true);
    expect(out).toContain("x();");
  });

  it("deduplicates identical imports", () => {
    const out = buildJsSource(["import a from 'a';", "import a from 'a';\nconsole.log(a)"]);
    expect(out.match(/import a from 'a'/g)).toHaveLength(1);
  });

  it("does not hoist import-like text in strings, comments or dynamic imports", () => {
    const cell = "// import x from 'y';\nconst s = `\nimport z from 'q';\n`;\nconst m = await import('node:os');";
    const out = buildJsSource([cell]);
    expect(out.trim()).toBe(cell);
  });

  it("keeps cell order for non-import code", () => {
    const out = buildJsSource(["const a = 1;", "const b = 2;"]);
    expect(out.indexOf("const a")).toBeLessThan(out.indexOf("const b"));
  });
});

describe("maskSource", () => {
  it("preserves length and newlines while hiding literals", () => {
    const src = 'a("x\\"}"); // c\n/* d\n */ \'}\'';
    const masked = maskSource(src);
    expect(masked).toHaveLength(src.length);
    expect(masked).not.toContain("}");
    expect(masked.split("\n")).toHaveLength(src.split("\n").length);
  });
});
