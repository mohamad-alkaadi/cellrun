import { describe, expect, it } from "vitest";
import { scanJava, needsSemicolon } from "@/lib/runners/hoist-java";
import { maskJava } from "@/lib/runners/java-mask";
import { buildJavaSource } from "@/lib/runners/java-source";

const kinds = (src: string) => scanJava(src).map((i) => i.kind);
const squash = (s: string) => s.replace(/\s+/g, " ").trim();

describe("maskJava", () => {
  it("blanks strings with escapes and char literals", () => {
    expect(squash(maskJava('a "x\\"}" b \'}\' c \'\\\'\' d'))).toBe("a b c d");
  });

  it("blanks text blocks including embedded quotes and braces", () => {
    expect(squash(maskJava('a """\n  { "q" \\""" }\n  """ b'))).toBe("a b");
  });

  it("blanks line and block comments", () => {
    expect(squash(maskJava("a // x {\nb /* } \n */ c"))).toBe("a b c");
  });

  it("keeps the length and the newlines", () => {
    const src = 'x """\n{\n""" y';
    expect(maskJava(src)).toHaveLength(src.length);
    expect(maskJava(src).split("\n")).toHaveLength(3);
  });
});

describe("scanJava", () => {
  it("classifies imports, static imports and package lines", () => {
    expect(kinds("import java.util.*;\nimport static java.lang.Math.max;\npackage a.b;")).toEqual(["import", "import", "package"]);
  });

  it("recognises class, interface, enum, record, annotation types and modifiers", () => {
    const src = "public class A { }\nfinal class B { }\nabstract class C { }\ninterface D { }\nenum E { X }\nrecord F(int x) { }\nsealed interface G permits H { }\n@interface I { }\n@FunctionalInterface\ninterface J { void f(); }";
    expect(kinds(src)).toEqual(Array(9).fill("type"));
    expect(scanJava(src)[8].text.startsWith("@FunctionalInterface\ninterface")).toBe(true);
  });

  it("removes public from hoisted types but keeps it on Main", () => {
    expect(scanJava("public class A { }")[0].text).toBe("class A { }");
    expect(scanJava("public final record P(int x) { }")[0].text).toBe("final record P(int x) { }");
    expect(scanJava("public class Main { }")[0].text).toBe("public class Main { }");
  });

  it("classifies methods, including generic, array and throws methods", () => {
    const src = "int twice(int x) { return x * 2; }\nstatic <T> List<T> id(List<T> l) { return l; }\nint[] arr() { return null; }\nvoid sleep() throws InterruptedException, java.io.IOException { }";
    expect(kinds(src)).toEqual(Array(4).fill("method"));
  });

  it("does not mistake statements for methods or types", () => {
    const src = 'System.out.println("a");\nint x = f(1);\nif (x > 0) { x++; }\nfor (int i = 0; i < 2; i++) { }\nvar r = new Thread(() -> { }) ;\nrecord = 5;\nfinal int y = 2;\nnew Object() { void f() { } }.f();';
    expect(kinds(src)).toEqual(Array(8).fill("body"));
  });

  it("keeps if/else, try/catch/finally and do/while together", () => {
    expect(scanJava("if (a) { b(); } else { c(); }\ntry { d(); } catch (Exception e) { } finally { f(); }\ndo { g(); } while (h());")).toHaveLength(3);
  });

  it("keeps array initialisers and anonymous classes in one statement", () => {
    expect(scanJava("int[] a = {1, 2};\nRunnable r = new Runnable() { public void run() { } };")).toHaveLength(2);
  });

  it("ignores braces and keywords inside text blocks and comments", () => {
    const src = 'String s = """\n  class Fake {\n  """;\n// class X {\nint y = 1;';
    expect(kinds(src)).toEqual(["body", "body"]);
  });

  it("adds a semicolon only where Java needs one", () => {
    expect([needsSemicolon("x++"), needsSemicolon("x++;"), needsSemicolon("if (a) { }"), needsSemicolon("int[] a = {1}"), needsSemicolon("do { } while (a)")]).toEqual([true, false, false, true, true]);
  });
});

describe("buildJavaSource", () => {
  it("hoists and deduplicates imports, drops package lines and wraps statements", () => {
    const src = buildJavaSource(["package demo;\nimport java.util.*;\nimport static java.lang.Math.max;", "import java.util.*;\nSystem.out.println(max(1, 2))"]);
    expect(src.match(/import java\.util\.\*;/g)).toHaveLength(1);
    expect(src).toContain("import static java.lang.Math.max;");
    expect(src).not.toContain("package");
    expect(src).toContain("public static void main(String[] args) throws Exception {\n        System.out.println(max(1, 2));\n    }");
  });

  it("hoists record, class, interface and enum without public, before Main", () => {
    const src = buildJavaSource(["public record P(int x) { }\npublic class Helper { }\npublic enum E { A }\npublic interface I { }", "System.out.println(new P(1));"]);
    expect(src).not.toMatch(/public (?:record|class Helper|enum|interface)/);
    expect(src.indexOf("record P")).toBeLessThan(src.indexOf("public class Main"));
    expect(src.match(/public class Main/g)).toHaveLength(1);
  });

  it("makes helper methods static members of Main", () => {
    const src = buildJavaSource(["int twice(int x) { return x * 2; }\npublic static int three() { return 3; }", "System.out.println(twice(3));"]);
    expect(src).toContain("    static int twice(int x)");
    expect(src).toContain("    public static int three()");
    expect(src).not.toContain("static static");
  });

  it("keeps text block content unchanged when indenting statements", () => {
    const src = buildJavaSource(['String s = """\n    hi\n    """;']);
    expect(src).toContain('        String s = """\n            hi\n            """;');
  });

  it("leaves checked exceptions to main's throws clause", () => {
    expect(buildJavaSource(["Thread.sleep(1)"])).toContain("throws Exception {\n        Thread.sleep(1);");
  });

  it("does not wrap when a cell defines its own Main class", () => {
    const src = buildJavaSource(["public class Main { public static void main(String[] a) { System.out.println(1); } }", "int ignored = 1;"]);
    expect(src.match(/class Main/g)).toHaveLength(1);
    expect(src).not.toContain("throws Exception");
  });

  it("does not add a second main when a cell defines a main method", () => {
    const src = buildJavaSource(["static void main(String[] a) { System.out.println(1); }"]);
    expect(src.match(/void main/g)).toHaveLength(1);
    expect(src).toContain("public class Main {\n    static void main");
  });

  it("still produces a runnable Main for type-only and empty cells", () => {
    expect(buildJavaSource(["class A { }"])).toContain("public static void main(String[] args) throws Exception {}");
    expect(buildJavaSource([])).toContain("public class Main");
  });
});
