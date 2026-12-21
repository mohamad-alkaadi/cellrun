import { describe, expect, it } from "vitest";
import { maskCSharp } from "@/lib/runners/csharp-mask";
import { buildCSharpSource } from "@/lib/runners/csharp-source";
import { needsSemicolon, scanCSharp } from "@/lib/runners/hoist-csharp";

const kinds = (src: string) => scanCSharp(src).map((i) => i.kind);
const squash = (s: string) => s.replace(/\s+/g, " ").trim();

describe("maskCSharp", () => {
  it("blanks regular, verbatim and escaped strings", () => {
    expect(squash(maskCSharp('a "x\\"}" b @"c:\\p""}" d'))).toBe("a b d");
  });

  it("blanks raw string literals of any quote count, including embedded quotes", () => {
    expect(squash(maskCSharp('a """x "y" }""" b'))).toBe("a b");
    expect(squash(maskCSharp('a """"x """ } """" b'))).toBe("a b");
    expect(squash(maskCSharp('a $"""{x} """ b'))).toBe("a b");
  });

  it("blanks interpolated strings including nested strings inside holes", () => {
    expect(squash(maskCSharp('a $"x {(b ? "}" : "{")} {{ y" c $@"q ""{z}"" " d'))).toBe("a c d");
  });

  it("blanks comments, char literals; keeps identifiers starting with @", () => {
    expect(squash(maskCSharp("a // x {\nb /* } */ c '}' '\\'' @class"))).toBe("a b c @class");
  });
});

describe("scanCSharp", () => {
  it("separates using directives from using statements", () => {
    const src = "using System;\nusing static System.Math;\nusing L = System.Collections.Generic.List<int>;\nglobal using System.IO;\nusing var f = File.OpenRead(\"x\");\nusing (var g = File.OpenRead(\"y\")) { }";
    expect(kinds(src)).toEqual(["using", "using", "using", "using", "body", "body"]);
  });

  it("classifies types: class, struct, record, enum, interface, delegate, namespace", () => {
    const src = "public class A { }\nstatic partial class B { }\nreadonly struct C { }\nrecord D(int X);\nrecord struct E(int X);\nenum F { X }\ninterface G { }\ndelegate int H(int x);\nnamespace N { class I { } }\n[Serializable]\nsealed class J { }";
    expect(kinds(src)).toEqual(Array(10).fill("type"));
    expect(scanCSharp(src)[9].text.startsWith("[Serializable]\nsealed")).toBe(true);
  });

  it("classifies methods and local functions, including expression-bodied, generic and tuple returns", () => {
    const src = "int F(int x) { return x; }\nstatic T Id<T>(T x) => x;\n(int a, int b) Pair() => (1, 2);\nasync Task<int> G() { return 1; }\nList<Dictionary<string, int>> M() { return null; }\nvoid W<T>(T x) where T : class { }";
    expect(kinds(src)).toEqual(Array(6).fill("method"));
  });

  it("keeps statements that look like declarations as statements", () => {
    const src = 'var x = new List<int>() { 1 };\nFunc<int,int> f = (a) => { return a; };\nif (x.Count > 0) { }\nelse if (x == null) { }\nforeach (var i in x) { }\nreturn Foo(1) ;\nnew Thing(1) { A = 2 }.Run();\nawait Task.Delay(1);\n(int a, int b) = (1, 2);\nConsole.WriteLine("class X { }");';
    expect(new Set(kinds(src))).toEqual(new Set(["body"]));
  });

  it("does not split on braces/semicolons inside literals and comments", () => {
    const src = 'var s = "}{;";\nvar t = @"class X {";\nvar u = $"{{ {1} }}";\nvar r = """\n  } ;\n  """;\n// class Y {\n/* ; */\nvar c = \'}\';';
    expect(kinds(src)).toEqual(["body", "body", "body", "body", "body"]);
  });

  it("keeps if/else, try/catch/finally and do/while together", () => {
    const src = "if (a) { } else { }\ntry { } catch (Exception e) { } finally { }\ndo { } while (a);\nwhile (b) { }";
    expect(kinds(src)).toEqual(["body", "body", "body", "body"]);
  });

  it("hoists assembly attributes", () => {
    expect(kinds("[assembly: System.CLSCompliant(true)]\nclass A { }")).toEqual(["assembly", "type"]);
  });
});

describe("needsSemicolon", () => {
  it("adds ; to bare expressions and initializers, not to closed control blocks", () => {
    expect(needsSemicolon("Console.WriteLine(1)")).toBe(true);
    expect(needsSemicolon("var p = new P { A = 1 }")).toBe(true);
    expect(needsSemicolon("int x = 1;")).toBe(false);
    for (const s of ["if (a) { }", "foreach (var i in x) { }", "do { } while (a);", "{ }", "try { } catch { }"]) {
      expect(needsSemicolon(s)).toBe(false);
    }
  });
});

describe("buildCSharpSource", () => {
  it("orders usings, statements, local functions and types", () => {
    const out = buildCSharpSource(["record P(int X);\nint Twice(int x) => x * 2;\nusing System.Text;", "using System.Text;\nvar p = new P(Twice(2));\nConsole.WriteLine(p)"]);
    expect(out.match(/using System.Text;/g)).toHaveLength(1);
    const at = (s: string) => out.indexOf(s);
    expect(at("using System.Text;")).toBeLessThan(at("var p"));
    expect(at("var p")).toBeLessThan(at("int Twice"));
    expect(at("int Twice")).toBeLessThan(at("record P"));
    expect(out).toContain("var p = new P(Twice(2));");
  });

  it("strips accessibility modifiers from local functions only", () => {
    const out = buildCSharpSource(["public static int F() => 1;\nConsole.WriteLine(F());"]);
    expect(out).toContain("static int F() => 1;");
    expect(out).not.toContain("public static int F");
  });

  it("emits a harmless statement when cells only declare types", () => {
    expect(buildCSharpSource(["class A { }"])).toBe("System.Console.Out.Flush();\n\nclass A { }\n");
  });

  it("respects a user-supplied Main inside a class by not emitting loose statements", () => {
    const out = buildCSharpSource(["class Program { static void Main(string[] a) { } }", "var x = 1;"]);
    expect(out).toBe("class Program { static void Main(string[] a) { } }\n");
  });

  it("wraps a top-level static Main method in class Program and adds static when missing", () => {
    const out = buildCSharpSource(["static void Main() { Helper(); }\nvoid Helper() { }"]);
    expect(out).toContain("class Program\n{\nstatic void Main()");
    expect(out).toContain("static void Helper()");
  });
});
