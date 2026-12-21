/** Multi-cell programs for every language: cell 1 = import + helper, cell 2 = call without any main wrapper. */
export interface LanguageCase {
  id: string;
  label: string;
  helper: string;
  call: string;
  broken: string;
  /** Text expected in the generated (wrapped) source. */
  wrapper: RegExp;
  /** Text expected in stderr for the deliberate error. */
  errorText: RegExp;
}

export const LANGUAGE_CASES: LanguageCase[] = [
  {
    id: "c", label: "C",
    helper: "#include <stdio.h>\nint square(int x) { return x * x; }",
    call: 'printf("%d\\n", square(7));',
    broken: "int broken = ;",
    wrapper: /int main\s*\(/, errorText: /error/i,
  },
  {
    id: "cpp", label: "C++",
    helper: "#include <iostream>\nint square(int x) { return x * x; }",
    call: "std::cout << square(7) << std::endl;",
    broken: "int broken = ;",
    wrapper: /int main\s*\(/, errorText: /error/i,
  },
  {
    id: "go", label: "Go",
    helper: 'import "fmt"\nfunc square(x int) int { return x * x }',
    call: "fmt.Println(square(7))",
    broken: "undefinedFunction(1)",
    wrapper: /func main\(\)/, errorText: /undefined/i,
  },
  {
    id: "rust", label: "Rust",
    helper: "use std::fmt::Display;\nfn square(x: i32) -> i32 { x * x }",
    call: 'println!("{}", square(7));',
    broken: 'let broken: i32 = "text";',
    wrapper: /fn main\(\)/, errorText: /error/i,
  },
  {
    id: "csharp", label: "C#",
    helper: "using System;\nint Square(int x) { return x * x; }",
    call: "Console.WriteLine(Square(7));",
    broken: 'int broken = "text";',
    wrapper: /Square/, errorText: /error CS/i,
  },
  {
    id: "java", label: "Java",
    helper: "import java.util.List;\nstatic int square(int x) { return x * x; }",
    call: "System.out.println(square(7));",
    broken: 'int broken = "text";',
    wrapper: /class Main[\s\S]*static void main/, errorText: /error/i,
  },
  {
    id: "javascript", label: "JavaScript",
    helper: 'import path from "node:path";\nfunction square(x) { return x * x; }',
    call: "console.log(square(7));",
    broken: 'throw new Error("boom");',
    wrapper: /square/, errorText: /boom/,
  },
  {
    id: "typescript", label: "TypeScript",
    helper: "type Num = number;\nfunction square(x: Num): Num { return x * x; }",
    call: "const result: number = square(7);\nconsole.log(result);",
    broken: 'throw new Error("boom");',
    wrapper: /square/, errorText: /boom/,
  },
];
