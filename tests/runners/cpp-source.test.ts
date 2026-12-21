import { describe, expect, it } from "vitest";
import { scanWith } from "@/lib/runners/c-scanner";
import { buildCppSource } from "@/lib/runners/cpp-source";
import { CPP_DIALECT } from "@/lib/runners/cpp-dialect";

const kinds = (src: string) => scanWith(src, CPP_DIALECT).map((i) => i.kind);

describe("C++ scanning", () => {
  it("hoists using declarations, aliases and namespaces", () => {
    expect(kinds("using namespace std;\nusing std::cout;\nusing Vec = std::vector<int>;")).toEqual(["directive", "directive", "type"]);
    expect(kinds("namespace a { int f() { return 1; } }\nint x = 1;")).toEqual(["type", "body"]);
  });

  it("classifies templates, classes, enum classes and forward declarations", () => {
    const src = [
      "template<typename T> T add(T a, T b) { return a + b; }",
      "template <class T, int N = 3> struct Box { T v[N]; };",
      "class Foo : public Base { public: int x; };",
      "enum class Color : int { Red, Green };",
      "class Fwd;",
    ].join("\n");
    expect(kinds(src)).toEqual(["function", "type", "type", "type", "type"]);
  });

  it("recognizes qualified, overloaded, operator and constructor definitions", () => {
    const src = [
      "std::vector<int> make(int n) { return {}; }",
      "int Foo::bar(int x) const { return x; }",
      "Foo::Foo(int x) : a(x), b(2) {}",
      "Foo operator+(const Foo& a, const Foo& b) { return a; }",
      "double area(double r) { return r; }\ndouble area(double w, double h) { return w * h; }",
    ].join("\n");
    expect(kinds(src)).toEqual(["function", "function", "function", "function", "function", "function"]);
  });

  it("keeps statements, calls, constructions and lambdas as body", () => {
    const src = [
      'std::cout << f(1) << "}";',
      'std::string s("abc");',
      "Foo f(3);",
      "std::vector<int> v{1, 2, 3};",
      "auto g = [](int a) { return a; };",
      "throw std::runtime_error(\"x\");",
      "try { f(); } catch (const std::exception& e) { g(); }",
    ].join("\n");
    expect(kinds(src).every((k) => k === "body")).toBe(true);
    expect(kinds(src)).toHaveLength(7);
  });

  it("treats typed prototypes as functions", () => {
    expect(kinds("int sub(int a, int b);\nvoid hello();\nstd::string join(const std::vector<std::string>& v);")).toEqual(["function", "function", "function"]);
  });
});

describe("buildCppSource", () => {
  it("hoists everything above main and wraps statements", () => {
    const out = buildCppSource(["#include <iostream>\nusing namespace std;\nstruct P { int x; };", "int twice(int x) { return x * 2; }", 'cout << twice(2);']);
    expect(out.indexOf("using namespace")).toBeLessThan(out.indexOf("struct P"));
    expect(out.indexOf("struct P")).toBeLessThan(out.indexOf("int twice"));
    expect(out).toMatch(/int main\(\) \{\n {4}cout << twice\(2\);\n {4}return 0;\n\}/);
  });

  it("does not wrap when the user defines main", () => {
    expect(buildCppSource(["int main() { return 0; }"]).match(/main\s*\(/g)).toHaveLength(1);
  });
});
