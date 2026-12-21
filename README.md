# CellRun

Local-first, Jupyter-style notebook runner for C, C++, Go, Rust, C#, Java, JavaScript and TypeScript (Phases 1–5).

```bash
npm install
npm run dev     # http://localhost:3000
npm test
npm run build
```

Requires `gcc` (C), `g++` (C++), `go` (Go), `rustc` (Rust), the .NET SDK `dotnet` (C#; tested with 10.0), a JDK with `javac` and `java` (Java; tested with 25) and Node 22.18+ (JavaScript/TypeScript) on the machine running the server.
Go builds share a cache in `<tmpdir>/cellrun-gocache<uid>` (a cold cache needs ~5 s to compile the standard library). It is used only by the `go build` step, never by the executed program, and is only trusted if it is a real directory owned by the server user with mode 0700; otherwise a slower per-run cache is used.

### Rust

Cells are merged into one `main.rs`: `use` / `extern crate` lines are deduplicated and hoisted, then `mod`, `type`, `const`, `static`,
`struct`, `enum`, `trait`, `impl`, `fn` and `macro_rules!` items, and every remaining statement runs inside `fn main()` (unless a cell defines
`fn main` itself). Statements without a trailing `;` get one. It is compiled with plain `rustc` and the newest edition it supports (no Cargo, warnings silenced)
into a per-run temp dir and executed as a separate process, so exit codes are exact (a panic is `101`). Compile limit 15 s, run limit 5 s.
`rustc` finds a rustup toolchain through `RUSTUP_HOME` / `CARGO_HOME`, which are passed to the compile step only.

### C#

Cells become one top-level-statements `Program.cs` (implicit usings on, nullable off): `using` directives are deduplicated and hoisted,
statements keep their order, methods become local functions, and `class` / `struct` / `record` / `enum` / `interface` / `delegate` / `namespace`
declarations go last (a C# rule). If a cell defines its own `static ... Main`, loose statements are not wrapped. `dotnet build` and the run
are separate processes (`dotnet main.dll`), so `return n;` / `Environment.Exit(n)` give exact exit codes. Build limit 20 s, run limit 5 s.

- A build takes about 7–8 s, **cold or warm**: the project has no packages, so a NuGet/CLI cache saves nothing. For that reason there is
  **no shared cache** (unlike Go): `DOTNET_CLI_HOME`, `NUGET_PACKAGES`, `HOME` and `TMPDIR` all point inside the per-run temp dir
  (mode 0700, owned by the server user) and are removed afterwards. They are passed to the build only, never to the executed program.
- The build is offline: its own `nuget.config` clears all package sources and is the only config restore may use (`RestoreConfigFile`),
  `NuGetAudit` is off and no app host is needed. Telemetry and the logo are off, and no build server or node is left running.
- The project directory carries empty `Directory.Build.props/.targets`, `Directory.Packages.props` and a `global.json`, and the build runs from it,
  so hostile config files in a shared temp root (`/tmp`) are never picked up.
- Compiler errors are reduced to `Program.cs(line,col): error CSxxxx: ...`; temp, project and SDK paths are removed.
- Missing `dotnet` / `rustc` returns exit code `127` with a clear message.

### Java

Cells are merged into one `Main.java`: `import` / `import static` lines are deduplicated and hoisted, top-level `class` / `interface` / `enum` / `record`
declarations (with their annotations) are hoisted, methods become `static` members of `class Main`, and every remaining statement runs inside
`public static void main(String[] args) throws Exception` (so checked exceptions need no `try`). Statements without a trailing `;` get one.
`javac` (limit 20 s) and `java -cp <runDir> Main` (limit 5 s) are separate processes, so `System.exit(n)` gives exact exit codes. An uncaught exception is `1`.

- **Helper classes cannot be `public`.** One file can hold only one public class, so `public` is removed from hoisted types (a type named `Main` keeps it).
- If a cell defines its own `class Main` with a `main` method, or a loose `void main(...)` method, nothing is wrapped and loose statements are ignored.
- A `package` line is dropped (the class is always run as `Main` from the run directory).
- Hoisted types and methods cannot see local variables declared in cells; keep shared state in a class (`static` fields) or pass it as arguments.
- Everything is created in the per-run temp dir and removed afterwards. `javac` / `java` get a minimal environment (`HOME`, `-Djava.io.tmpdir` and `-Duser.home` point into the run dir), so `JAVA_TOOL_OPTIONS`,
  `_JAVA_OPTIONS`, `JDK_JAVA_OPTIONS` and `CLASSPATH` from the host are never inherited. Compiler warnings are hidden, errors are shown as `Main.java:LINE: error: ...`, and temp and JDK paths are removed.
- A missing `javac` (for example a JRE without the compiler) or `java` returns exit code `127` with a clear message.

### Toolchain versions (Auto)

No compiler or runtime version is pinned. Each runner adapts to what is installed, probing lazily and caching successful probes per server process (failures are retried):

| Language | Auto behaviour |
| :-- | :-- |
| C / C++ | No `-std=` flag: the installed compiler's default standard (for example gnu23 on new GCC, gnu17 on older ones). |
| Rust | `--edition` is the newest stable edition reported by `rustc --help` (future editions such as 2027 are picked up automatically); falls back to the `rustc` version (`>= 1.85` 2024, `>= 1.56` 2021, `>= 1.31` 2018) and omits the flag on older compilers. |
| C# | `<TargetFramework>` is `net<major>.0` of the highest SDK in `dotnet --list-sdks`; `LangVersion` stays default so the SDK picks the matching C# version. |
| Java | No `--source` / `--target` / `--release` flag: `javac` and `java` use the installed JDK's default language level. `javac -version` / `java -version` are probed (cached) only to word error messages. |
| Go | `go.mod` gets `go <major>.<minor>` from `go version` (`GOTOOLCHAIN=local`, so nothing is downloaded). |
| JavaScript / TypeScript | Plain `node`. TypeScript needs Node 22.18+ (built-in type stripping); older Node reports a clear message with the detected version. |

Auto means one setting per language. Breaking changes between standards (C17 vs C23, Rust editions) cannot all be active under one flag, so code written for an older standard may need a small change on a newer toolchain.

`Ctrl+/` toggles `//` comments, which all eight languages share.

## End-to-end tests (Playwright)

`tests/e2e/` drives a real Chromium against the real server: all 8 languages, every Colab keyboard shortcut, the toolchain install guide and a responsive-overflow check. Any `console.error` or `pageerror` fails a test.

```bash
npx playwright install chromium   # once
npm run build
npm run test:e2e                  # starts `next start` on port 3100, runs serially (workers: 1)
E2E_DEV=1 npx playwright test     # dev-CSP smoke check against `next dev` (port 3101): zero console errors
```

The language tests compile and run code, so they need every toolchain installed (about 2 minutes). Reports go to `playwright-report/` (git-ignored). `npm test` (Vitest) does not run them.

## Deploying to Vercel

The app builds with zero config (`next build`), so importing the repo into Vercel works as-is.
Things to know before you do:

- **The execute API runs arbitrary code on the server.** By default it only accepts requests whose
  Host is `localhost`, `127.0.0.1` or `[::1]`, so a Vercel deployment will answer 403. To allow your
  deployment's hostname, set the server-side env var `CELLRUN_ALLOWED_HOSTS` (comma-separated, e.g.
  `my-notebook.vercel.app`). Only do this for a private deployment (Vercel Deployment Protection / password),
  because anyone who can reach the URL can run code on it.
- Vercel's runtime has Node but normally no compilers; C, C++, Go, Rust, C# and Java cells need local toolchains and will
  report `gcc` / `g++` / `go` / `rustc` / `dotnet` / `javac is not installed` (exit code 127) there. JavaScript and TypeScript cells work (5 s run limit, route `maxDuration` is 30 s).
- Nothing is stored server-side: notebooks are saved and loaded as `.json` files in the browser.
