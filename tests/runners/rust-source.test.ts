import { describe, expect, it } from "vitest";
import { scanRust } from "@/lib/runners/hoist-rust";
import { maskRust } from "@/lib/runners/rust-mask";
import { buildRustSource } from "@/lib/runners/rust-source";

const kinds = (src: string) => scanRust(src).map((i) => i.kind);

describe("maskRust", () => {
  it("blanks nested block comments and line comments", () => {
    const src = "a /* x /* y */ still */ b // tail\nc";
    const m = maskRust(src);
    expect(m).toHaveLength(src.length);
    expect(m.replace(/\s+/g, " ")).toBe("a b c");
  });

  it("blanks raw strings with hashes, containing quotes and braces", () => {
    expect(maskRust('let s = r##"a "# } {"##; x').replace(/\s+/g, " ")).toBe("let s = ; x");
    expect(maskRust('br"}" y').trim()).toBe("y");
  });

  it("does not treat lifetimes as char literals but blanks char literals", () => {
    expect(maskRust("fn f<'a>(x: &'a str) {}")).toBe("fn f<'a>(x: &'a str) {}");
    const chars = "let c = '}'; let d = '\\''; let e = '\\u{1F600}'; let f = '😀'; end";
    expect(maskRust(chars).replace(/\s+/g, " ")).toBe("let c = ; let d = ; let e = ; let f = ; end");
    expect(maskRust("let c = '}'; z")).toBe("let c =    ; z");
    expect(maskRust("'outer: loop {}")).toBe("'outer: loop {}");
  });

  it("handles escaped quotes and multi-line strings", () => {
    expect(maskRust('"a\\"}\nb" x').replace(/\s+/g, " ").trim()).toBe("x");
  });
});

describe("scanRust", () => {
  it("classifies use, extern crate, declarations and statements", () => {
    const src = "use std::fmt;\nextern crate core;\nconst N: usize = 3;\nstatic S: i32 = 1;\ntype A = Vec<u8>;\nlet x = 1;\nprintln!(\"{}\", x);";
    expect(kinds(src)).toEqual(["use", "use", "decl", "decl", "decl", "body", "body"]);
  });

  it("treats struct/enum/trait/impl/mod/fn with visibility and modifiers as declarations", () => {
    const src = "pub struct A;\npub(crate) enum B { X }\ntrait T { fn f(&self); }\nimpl T for A { fn f(&self) {} }\nmod m { pub fn g() {} }\nconst fn c() -> i32 { 1 }\nunsafe fn u() {}\nasync fn a() {}\nunion U { a: u32 }";
    expect(new Set(kinds(src))).toEqual(new Set(["decl"]));
    expect(kinds(src)).toHaveLength(9);
  });

  it("keeps blocks, closures and const blocks as statements", () => {
    expect(kinds("unsafe { }\nasync { 1 };\nconst { 1 };\nlet f = |x| { x };\nfor i in 0..3 { }")).toEqual(["body", "body", "body", "body", "body"]);
  });

  it("does not split on braces or semicolons inside strings, raw strings, chars and comments", () => {
    const src = 'let a = "}{;";\nlet b = r#"fn x() { "#;\nlet c = \'}\';\n/* fn y() { */\nlet d = 1; // struct Z {';
    expect(kinds(src)).toEqual(["body", "body", "body", "body"]);
  });

  it("keeps if/else chains and method chains on blocks together", () => {
    const src = "let v = if a { 1 } else if b { 2 } else { 3 };\nmatch x { _ => {} }\n    .clone();\nif a {\n} else {\n}";
    expect(kinds(src)).toEqual(["body", "body", "body"]);
  });

  it("attaches outer attributes to the next item and hoists inner attributes", () => {
    const items = scanRust("#![allow(dead_code)]\n#[derive(Debug, Clone)]\n#[allow(x)]\nstruct S { a: i32 }");
    expect(items.map((i) => i.kind)).toEqual(["crate", "decl"]);
    expect(items[1].text).toBe("#[derive(Debug, Clone)]\n#[allow(x)]\nstruct S { a: i32 }");
  });

  it("handles generics, where clauses and array types in signatures", () => {
    const src = "fn f<T: Copy>(x: [T; 2]) -> [T; 2] where T: Copy { x }\nstruct W<const N: usize>([u8; N]);";
    expect(kinds(src)).toEqual(["decl", "decl"]);
  });

  it("hoists macro_rules", () => {
    expect(kinds("macro_rules! m { () => { 1 }; }\nm!();")).toEqual(["decl", "body"]);
  });
});

describe("buildRustSource", () => {
  it("hoists across cells, dedupes use lines and wraps statements in main", () => {
    const out = buildRustSource(["use std::io;\nfn a() -> i32 { 1 }", "use std::io;\nlet x = a();\nprintln!(\"{}\", x)"]);
    expect(out.match(/use std::io;/g)).toHaveLength(1);
    expect(out.indexOf("fn a()")).toBeLessThan(out.indexOf("fn main()"));
    expect(out).toContain("    println!(\"{}\", x);\n}");
  });

  it("keeps crate attributes first and terminates unterminated statements", () => {
    const out = buildRustSource(["#![allow(unused)]\nuse std::fmt;", "let s = S { a: 1 }"]);
    expect(out.startsWith("#![allow(unused)]\n\nuse std::fmt;")).toBe(true);
    expect(out).toContain("let s = S { a: 1 };");
  });

  it("does not append a semicolon after closed blocks", () => {
    expect(buildRustSource(["for i in 0..2 { }"])).toContain("    for i in 0..2 { }\n}");
  });

  it("skips wrapping when the user defines fn main (any visibility/attrs)", () => {
    for (const main of ["fn main() { }", "pub fn main() { }", "#[allow(x)]\nfn main() { }"]) {
      expect(buildRustSource([main, "let x = 1;"]).match(/fn main/g)).toHaveLength(1);
    }
    expect(buildRustSource(["fn main_helper() {}", "let x = 1;"])).toContain("fn main()");
  });

  it("emits an empty main for an empty notebook", () => {
    expect(buildRustSource([""])).toBe("fn main() {\n\n}\n");
  });
});
