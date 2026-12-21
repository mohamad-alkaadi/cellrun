# CellRun

Local-first, Jupyter-style notebook runner for C, C++, Go, Rust, C#, JavaScript and TypeScript (Phases 1–3).

```bash
npm install
npm run dev     # http://localhost:3000
npm test
npm run build
```

Requires `gcc` (C), `g++` (C++), `go` (Go), `rustc` (Rust), the .NET SDK `dotnet` (C#; tested with 10.0) and Node 22.18+ (JavaScript/TypeScript) on the machine running the server.
Go builds share a cache in `<tmpdir>/cellrun-gocache<uid>` (a cold cache needs ~5 s to compile the standard library). It is used only by the `go build` step, never by the executed program, and is only trusted if it is a real directory owned by the server user with mode 0700; otherwise a slower per-run cache is used.

### Rust

Cells are merged into one `main.rs`: `use` / `extern crate` lines are deduplicated and hoisted, then `mod`, `type`, `const`, `static`,
`struct`, `enum`, `trait`, `impl`, `fn` and `macro_rules!` items, and every remaining statement runs inside `fn main()` (unless a cell defines
`fn main` itself). Statements without a trailing `;` get one. It is compiled with plain `rustc --edition 2021` (no Cargo, warnings silenced)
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

`Ctrl+/` toggles `//` comments, which all seven languages share.

## Deploying to Vercel

The app builds with zero config (`next build`), so importing the repo into Vercel works as-is.
Things to know before you do:

- **The execute API runs arbitrary code on the server.** By default it only accepts requests whose
  Host is `localhost`, `127.0.0.1` or `[::1]`, so a Vercel deployment will answer 403. To allow your
  deployment's hostname, set the server-side env var `CELLRUN_ALLOWED_HOSTS` (comma-separated, e.g.
  `my-notebook.vercel.app`). Only do this for a private deployment (Vercel Deployment Protection / password),
  because anyone who can reach the URL can run code on it.
- Vercel's runtime has Node but normally no compilers; C, C++, Go, Rust and C# cells need local toolchains and will
  report `gcc` / `g++` / `go` / `rustc` / `dotnet is not installed` (exit code 127) there. JavaScript and TypeScript cells work (5 s run limit, route `maxDuration` is 30 s).
- Nothing is stored server-side: notebooks are saved and loaded as `.json` files in the browser.
