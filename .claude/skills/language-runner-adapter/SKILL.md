---
name: language-runner-adapter
description: Design and implement local code execution adapters under src/lib/runners/ for C, C++, C#, Rust, Go, JavaScript, and TypeScript using the rolling rebuild strategy.
---

# Language Runner Adapter Specification

When adding or modifying a language runner under `src/lib/runners/`:

1. **Unified Interface:** Every runner must accept `{ language, cellsUpToN }` and return `{ stdout, stderr, exitCode, generatedSource, executionTimeMs }`.
2. **Rolling Rebuild (Compiled Languages):**
   - **C (`gcc`/`clang`) & C++ (`g++`/`clang++`):** Hoist `#include`, `#define`, `typedef`, `struct`, `using`, and function definitions above `main()`. Wrap remaining statements inside `int main(void) { ... }`.
   - **Go (`go run`):** Hoist `import`, `type`, and `func` definitions above `func main()`.
   - **Rust (`rustc`):** Hoist `use`, `struct`, `impl`, and `fn` definitions above `fn main()`. Avoid full Cargo builds for single-file execution.
   - **C# (`dotnet run`):** Hoist `using` directives and class/method declarations; allow top-level statements.
3. **Sequential Execution (JS / TS):**
   - **JavaScript (`node`) & TypeScript (`node`/`bun`/`deno`):** Concatenate cells `1..N` sequentially, hoisting `import` and `import type` statements to the top.
4. **Safety & Cleanup:**
   - Always write merged files to an isolated temporary directory and clean them up after execution.
   - Enforce a configurable execution timeout (e.g., 5 seconds) to kill infinite loops.
   - Always return `generatedSource` so the UI can show the user the exact wrapped file.
