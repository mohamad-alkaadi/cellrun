import { describe, expect, it } from "vitest";
import { extractSymbols } from "@/lib/autocomplete/symbols";
import { findImports } from "@/lib/autocomplete/imports";
import { symbolsForModules } from "@/lib/autocomplete/header-map";
import { complete } from "@/lib/autocomplete/complete";
import type { Language } from "@/lib/runners/types";

const names = (src: string, lang: Language, kind?: string): string[] =>
  extractSymbols([src], lang).filter((c) => !kind || c.kind === kind).map((c) => c.label);

describe("symbol extraction per language", () => {
  it("C: functions, params, variables, types, macros", () => {
    const src = "#define LIMIT 10\nstruct Point { int x; };\nint add(int a, char *b) { int total = 1; return total; }";
    expect(names(src, "c")).toEqual(expect.arrayContaining(["LIMIT", "Point", "add", "a", "b", "total"]));
    expect(names(src, "c")).not.toContain("return");
  });

  it("C++: using aliases and namespaces", () => {
    expect(names("using Big = long long;\nnamespace util {}\nclass Foo {};", "cpp")).toEqual(expect.arrayContaining(["Big", "util", "Foo"]));
  });

  it("Go: funcs, receivers, var, :=, types", () => {
    const src = "type Shape struct{}\nfunc (s Shape) Area(w, h int) int { total := w * h\n return total }\nvar count, other = 1, 2";
    expect(names(src, "go")).toEqual(expect.arrayContaining(["Shape", "Area", "w", "h", "total", "count", "other"]));
  });

  it("Rust: fn, let, struct, params", () => {
    const src = "struct Cat;\nfn speak(name: &str, mut n: i32) { let sound = 1; }";
    expect(names(src, "rust")).toEqual(expect.arrayContaining(["Cat", "speak", "name", "n", "sound"]));
  });

  it("C#: methods, locals, records", () => {
    const src = "record Person(string Name);\nint Square(int value) { var result = value * value; return result; }";
    expect(names(src, "csharp")).toEqual(expect.arrayContaining(["Person", "Square", "value", "result"]));
  });

  it("Java: methods, interfaces, locals", () => {
    const src = "interface Shape {}\nstatic int twice(int x) { int doubled = x * 2; return doubled; }";
    expect(names(src, "java")).toEqual(expect.arrayContaining(["Shape", "twice", "x", "doubled"]));
  });

  it("JavaScript: functions, arrows, destructuring, classes", () => {
    const src = "function greet(name, loud) {}\nconst add = (a, b) => a + b;\nconst { alpha, beta: gamma } = obj;\nclass Widget {}";
    expect(names(src, "javascript")).toEqual(expect.arrayContaining(["greet", "name", "loud", "add", "a", "b", "alpha", "gamma", "Widget"]));
  });

  it("TypeScript: interfaces, type aliases, typed params", () => {
    const src = "interface User { id: number }\ntype Id = string;\nfunction load(id: Id, retries?: number): User { return null as any; }";
    expect(names(src, "typescript")).toEqual(expect.arrayContaining(["User", "Id", "load", "id", "retries"]));
  });

  it("gathers symbols from every cell", () => {
    expect(names("int a1 = 1;", "c").concat(extractSymbols(["int b2 = 2;"], "c").map((c) => c.label))).toEqual(["a1", "b2"]);
    expect(extractSymbols(["int a1 = 1;", "int b2 = 2;"], "c").map((c) => c.label)).toEqual(["a1", "b2"]);
  });

  it("ignores words inside comments and strings", () => {
    const c = '// int hidden = 1;\n/* int hidden2 = 2; */\nchar *s = "int hidden3 = 3;";';
    expect(names(c, "c")).toEqual(["s"]);
    expect(names("// const ghost = 1;\nconst msg = 'const phantom = 2';", "javascript")).toEqual(["msg"]);
    expect(names('// fn ghost() {}\nlet text = "fn phantom() {}";', "rust")).toEqual(["text"]);
    expect(names('// int ghost = 1;\nString t = "int phantom = 2;";', "java")).toEqual(["t"]);
    expect(names('// var ghost = 1;\nvar t = "var phantom = 2;";', "csharp")).toEqual(["t"]);
    expect(names('// var ghost = 1\nvar t = "var phantom = 2"', "go")).toEqual(["t"]);
  });
});

describe("imports", () => {
  it("detects C headers and unlocks their symbols", () => {
    const imp = findImports("#include <stdio.h>\n// #include <math.h>\n", "c");
    expect(imp.modules).toEqual(["stdio.h"]);
    expect(symbolsForModules(imp.modules, "c")).toEqual(expect.arrayContaining(["printf", "fprintf", "scanf", "fgets", "fopen"]));
    expect(symbolsForModules(["stdlib.h"], "c")).toEqual(expect.arrayContaining(["malloc", "free", "calloc"]));
  });

  it("detects Go imports, blocks and aliases", () => {
    expect(findImports('import "fmt"', "go").modules).toEqual(["fmt"]);
    const block = findImports('import (\n  "os"\n  str "strings"\n)', "go");
    expect(block.modules).toEqual(["os", "strings"]);
    expect(block.names).toEqual(["str"]);
    expect(symbolsForModules(["fmt"], "go")).toEqual(expect.arrayContaining(["Println", "Printf", "Sprintf"]));
  });

  it("detects named JS/TS imports", () => {
    const imp = findImports('import { foo, bar as baz } from "lib";\nimport def, * as ns from "x";', "typescript");
    expect(imp.names).toEqual(expect.arrayContaining(["foo", "baz", "def", "ns"]));
    expect(imp.modules).toEqual(["lib", "x"]);
  });

  it("detects Java static and wildcard imports", () => {
    const imp = findImports("import static java.lang.Math.sqrt;\nimport java.util.*;", "java");
    expect(imp.names).toContain("sqrt");
    expect(symbolsForModules(imp.modules, "java")).toContain("ArrayList");
  });

  it("detects C# usings and Rust use paths", () => {
    expect(symbolsForModules(findImports("using System.Linq;", "csharp").modules, "csharp")).toContain("Select");
    const rust = findImports("use std::collections::{HashMap, HashSet};\nuse std::io::Write as W;", "rust");
    expect(rust.names).toEqual(expect.arrayContaining(["HashMap", "HashSet", "W"]));
    expect(symbolsForModules(findImports("use std::collections::*;", "rust").modules, "rust")).toContain("BTreeMap");
  });

  it("ranks imported and defined symbols in suggestions", () => {
    const out = complete("myHel", ["int myHelperValue = 3;"], "c").map((c) => c.label);
    expect(out[0]).toBe("myHelperValue");
    expect(complete("Printl", ['import "fmt"'], "go")[0].label).toBe("Println");
    expect(complete("fo", ['import { foo } from "lib";'], "javascript").map((c) => c.label)).toContain("foo");
  });
});
