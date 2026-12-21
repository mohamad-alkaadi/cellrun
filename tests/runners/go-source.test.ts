import { describe, expect, it } from "vitest";
import { buildGoSource } from "@/lib/runners/go-source";
import { scanGo } from "@/lib/runners/hoist-go";

describe("scanGo", () => {
  it("parses single and multi-line import blocks into specs", () => {
    const items = scanGo('import "fmt"\nimport (\n\t"os"\n\tstr "strings" // alias\n\t_ "embed"\n)');
    expect(items.map((i) => i.text)).toEqual(['"fmt"', '"os"', 'str "strings"', '_ "embed"']);
    expect(items.every((i) => i.kind === "import")).toBe(true);
  });

  it("classifies declarations and statements by Go newline rules", () => {
    const src = 'type P struct {\n\tX int\n}\nconst A = 1\nvar (\n\tb = 2\n)\nfunc f(a int) int {\n\treturn a\n}\nx := f(1)\nfmt.Println(x)';
    expect(scanGo(src).map((i) => i.kind)).toEqual(["decl", "decl", "decl", "decl", "body", "body"]);
  });

  it("treats method declarations as decls but anonymous funcs as body", () => {
    const items = scanGo("func (p P) Name() string { return \"x\" }\nfunc() { println(1) }()");
    expect(items.map((i) => i.kind)).toEqual(["decl", "body"]);
  });

  it("ignores braces and keywords inside strings, raw strings, runes and comments", () => {
    const src = 's := "}{ func"\nr := `line1 }\nline2 \\`\nc := \'{\' // type X struct {\n/* import "x" */\nfmt.Println(s, r, c)';
    const items = scanGo(src);
    expect(items.map((i) => i.kind)).toEqual(["body", "body", "body", "body"]);
    expect(items[1].text).toContain("line2");
  });

  it("continues statements across operator, comma and open-paren line ends", () => {
    const items = scanGo("total := 1 +\n\t2 +\n\t3\nfmt.Println(\n\ttotal,\n)");
    expect(items).toHaveLength(2);
  });

  it("keeps else chains in one item and drops the package clause", () => {
    const items = scanGo("package foo\nif x {\n} else {\n}");
    expect(items.map((i) => i.kind)).toEqual(["package", "body"]);
  });
});

describe("buildGoSource", () => {
  it("merges, deduplicates imports and wraps statements in main", () => {
    const out = buildGoSource(['import "fmt"\nfunc sq(x int) int { return x * x }', 'import (\n\t"fmt"\n\t"os"\n)\nfmt.Println(sq(3))\nos.Exit(0)']);
    expect(out.startsWith("package main\n\nimport (\n\t\"fmt\"\n\t\"os\"\n)")).toBe(true);
    expect(out.match(/"fmt"/g)).toHaveLength(1);
    expect(out.indexOf("func sq")).toBeLessThan(out.indexOf("func main()"));
    expect(out).toContain("func main() {\n\tfmt.Println(sq(3))\n\tos.Exit(0)\n}");
  });

  it("does not auto-wrap when a cell defines main", () => {
    const out = buildGoSource(['import "fmt"\nfunc main() { fmt.Println(1) }']);
    expect(out.match(/func main\(/g)).toHaveLength(1);
  });

  it("emits a valid empty main for empty input", () => {
    expect(buildGoSource([""])).toBe("package main\n\nfunc main() {\n\n}\n");
  });
});
