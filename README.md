# CellRun

Local-first, Jupyter-style notebook runner for C, C++, Go, Rust, C#, Java, JavaScript and TypeScript.

```bash
npm install
npm run dev     # http://localhost:3000
npm test
npm run build
```

Requires `gcc` (C), `g++` (C++), `go` (Go), `rustc` (Rust), the .NET SDK `dotnet` (C#; tested with 10.0), a JDK with `javac` and `java` (Java; tested with 25) and Node 22.18+ (JavaScript/TypeScript) on the machine running the server.
Go builds share a cache in `<tmpdir>/cellrun-gocache<uid>` (a cold cache needs ~5 s to compile the standard library). It is used only by the `go build` step, never by the executed program, and is only trusted if it is a real directory owned by the server user with mode 0700; otherwise a slower per-run cache is used.

## Home launcher and workspace storage

`/` is a Colab-style launcher: search, **+ New notebook**, **Import notebook**, a quick-start card per language (uninstalled languages are dimmed and open the install guide), **Recents** (Open, Rename, Export `.json`, Delete) and the toolchain status. Notebooks open at `/notebook/<id>`; `Ctrl+S` (or **Save**) writes them to disk, edits are also auto-saved 1.5 s after you stop typing, and the CellRun logo returns home.

Notebooks live in a **workspace folder**: `$CELLRUN_WORKSPACE` if set, otherwise `~/CellRun` (never relative to the working directory, so a standalone build behaves the same). It is created on first use (mode `0700` on POSIX).

- **Files are `nb-<uuid>.cellrun.json`.** The human title is stored only inside the JSON, so titles such as `a:b*c?` or `CON` never break a save. The file holds `{ format, id, title, revision, updatedAt, notebook }`; `notebook` is the same `{ version, language, cells }` document that **Export .json** downloads, and legacy exports from earlier phases import unchanged.
- **Atomic writes.** Each save goes to a unique `.tmp` file in the same folder, is `fsync`ed, renamed over the target (short retry on `EBUSY`/`EPERM`/`EACCES` for Windows antivirus/sync locks) and the folder is `fsync`ed (POSIX). A failed save removes its temp file and the previous file stays intact. Stale `.tmp` files (older than 60 s) are swept on list/load.
- **Two-tab safety.** Every file has a `revision` (starts at 1, +1 per save). `PUT /api/projects/<id>` needs `expectedRevision`; if the disk moved ahead it answers `409` with the disk `revision` / `updatedAt`, and the notebook shows **Reload from disk** / **Overwrite disk** (`overwrite: true`). Auto-save pauses while a conflict is open.
- **Hardening.** Ids are allowlisted (`nb-<uuid>`), resolved paths must stay directly inside the workspace, and symlinked notebook files or a symlinked workspace folder are refused (symlinked parents such as `/var` on macOS are fine). Corrupt files are skipped and counted in the list. Errors (`ENOSPC`, `EROFS`, missing file, conflict) are mapped to fixed messages without host paths. All `/api/projects` routes use the same Host/Origin/Fetch-Metadata/client-header guard as `/api/execute`, send `Cache-Control: no-store` and cap body size; the server-rendered pages also refuse non-local Hosts.

| Route | Purpose |
| :-- | :-- |
| `GET /api/projects` | List `{ id, title, language, cellCount, revision, updatedAt }`, newest first, plus a `skipped` count |
| `POST /api/projects` | `{ title, language }` creates, `{ title, notebook }` imports |
| `GET /api/projects/<id>` | Notebook plus metadata |
| `PUT /api/projects/<id>` | Atomic save (`expectedRevision`, optional `overwrite`, optional `title`) |
| `PATCH /api/projects/<id>` | Rename (`title`, `expectedRevision`) |
| `DELETE /api/projects/<id>` | Delete the file |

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

`tests/e2e/` drives a real Chromium against the real server: all 8 languages, every Colab keyboard shortcut, the toolchain install guide, the home launcher flow (create, save, recents, rename, export, delete, two-tab 409) and a responsive-overflow check. Notebooks created by the tests go to a temporary `CELLRUN_WORKSPACE` that is emptied at the start of each run. Any `console.error` or `pageerror` fails a test.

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
- Notebooks are stored in the server's workspace folder (`CELLRUN_WORKSPACE`, default `~/CellRun`); on a read-only or ephemeral filesystem saving fails with a clear message, so point `CELLRUN_WORKSPACE` at a writable volume.
