import { describe, expect, it } from "vitest";
import { buildCSource } from "@/lib/runners/c-source";
import { scanC } from "@/lib/runners/c-scanner";

describe("scanC classification", () => {
  it("classifies directives, typedefs, structs, functions, prototypes and statements", () => {
    const src = [
      "#include <stdio.h>",
      "#define N 3",
      "typedef unsigned int u32;",
      "struct P { int x; int y; };",
      "int add(int a, int b) { return a + b; }",
      "int sub(int a, int b);",
      'printf("%d", add(1, 2));',
    ].join("\n");
    expect(scanC(src).map((i) => i.kind)).toEqual(["directive", "directive", "type", "type", "function", "function", "body"]);
  });

  it("keeps nested braces inside one function item", () => {
    const items = scanC("int f(int n) { if (n) { while (n) { n--; } } return n; }\nf(2);");
    expect(items.map((i) => i.kind)).toEqual(["function", "body"]);
  });

  it("ignores braces and semicolons inside strings and comments", () => {
    const items = scanC('printf("}{;");\n/* } */ int x = 1; // {');
    expect(items.map((i) => i.kind)).toEqual(["body", "body"]);
  });

  it("treats control flow blocks and else chains as body", () => {
    const items = scanC("if (1) { puts(\"a\"); } else { puts(\"b\"); }\nfor (int i=0;i<2;i++) { puts(\"x\"); }");
    expect(items.map((i) => i.kind)).toEqual(["body", "body"]);
  });

  it("treats initializer lists and struct variables as body", () => {
    const items = scanC("int a[] = {1, 2, 3};\nstruct P p = {1, 2};");
    expect(items.map((i) => i.kind)).toEqual(["body", "body"]);
  });

  it("handles typedef struct with trailing name and multi-line #define", () => {
    const items = scanC("typedef struct { int a; } T;\n#define ADD(a,b) \\\n  ((a)+(b))");
    expect(items.map((i) => i.kind)).toEqual(["type", "directive"]);
    expect(items[1].text).toContain("((a)+(b))");
  });

  it("does not mistake calls or assignments for prototypes", () => {
    const items = scanC("puts(\"x\");\nx = add(1, 2);\nint y = add(1, 2);\nreturn foo(1);");
    expect(items.every((i) => i.kind === "body")).toBe(true);
  });

  it("recognizes pointer-returning functions", () => {
    expect(scanC("char *dup(const char *s) { return 0; }")[0].kind).toBe("function");
  });
});

describe("buildCSource", () => {
  it("hoists everything above main and wraps statements", () => {
    const out = buildCSource(['#include <stdio.h>\nint sq(int x){return x*x;}', 'printf("%d\\n", sq(3));']);
    expect(out.indexOf("#include")).toBeLessThan(out.indexOf("int sq"));
    expect(out.indexOf("int sq")).toBeLessThan(out.indexOf("int main(void)"));
    expect(out).toMatch(/int main\(void\) \{\n {4}printf\("%d\\n", sq\(3\)\);\n {4}return 0;\n\}/);
  });

  it("deduplicates repeated includes across cells", () => {
    const out = buildCSource(["#include <stdio.h>", "#include <stdio.h>\nputs(\"a\");"]);
    expect(out.match(/#include <stdio.h>/g)).toHaveLength(1);
  });

  it("emits types before functions regardless of cell order", () => {
    const out = buildCSource(["int get(struct P *p){return p->x;}", "struct P { int x; };"]);
    expect(out.indexOf("struct P {")).toBeLessThan(out.indexOf("int get"));
  });

  it("does not add a wrapper when the user defines main", () => {
    const out = buildCSource(["#include <stdio.h>\nint main(void){ puts(\"hi\"); return 0; }"]);
    expect(out.match(/main\s*\(/g)).toHaveLength(1);
  });

  it("produces a valid empty main for empty input", () => {
    expect(buildCSource([""])).toContain("int main(void) {");
  });
});
