# CellRun

Local-first, Jupyter-style notebook runner for C, C++, Go, Rust, C#, Java, JavaScript and TypeScript.

## Install & run

CellRun is a **local web app with a command-line launcher** (like Jupyter): you run `cellrun`, it starts a server on `127.0.0.1` and opens your browser. No Electron, no account, nothing to deploy. Works on **Windows 10/11, macOS and Linux**.

### Prerequisites

- **Node.js 22.18 or newer** (`node -v`). This is also what lets TypeScript cells run (built-in type stripping). Get it from [nodejs.org](https://nodejs.org) or a version manager (nvm, fnm, Volta, Homebrew, winget).
- **Compilers are optional.** Install only the languages you want: `gcc` (C), `g++` (C++), `go`, `rustc`, the .NET SDK `dotnet` (C#; tested with 10.0) and a JDK with `javac`/`java` (Java; tested with 25). CellRun detects what is installed automatically; missing languages are dimmed and the built-in **Install Guide** (Toolchains button) shows the commands for your OS. JavaScript and TypeScript need nothing beyond Node.

### Option 1: install from source and run from anywhere

```bash
git clone <repository-url> cellrun
cd cellrun
npm ci
npm run build      # builds the app and stages the standalone server in dist/standalone
npm link           # puts the `cellrun` command on your PATH
```

Open a **new terminal** and run `cellrun` from any folder. (On Windows, npm creates `cellrun.cmd` / `cellrun.ps1` shims; on Linux/macOS the script is already executable. If `npm link` needs `sudo` on Linux, set a user-level npm prefix once instead: `npm config set prefix ~/.npm-global` and add `~/.npm-global/bin` to your PATH. Never run it as root.)

```bash
git pull && npm ci && npm run build   # update: rebuild after every pull, the link keeps pointing at this folder
npm unlink -g cellrun                 # uninstall the command (then delete the folder if you like)
```

### Option 2: via npm (once published)

CellRun is not published yet. When it is:

```bash
npm install -g cellrun      # install the `cellrun` command
npx cellrun                 # or run it once without installing
npm uninstall -g cellrun
```

Releases are meant to be published from GitHub Actions with npm **Trusted Publishing** (OIDC, no long-lived token) and `--provenance`, so the package on npm can be traced back to the exact commit and workflow run that built it.

### Running from any directory

| Command | What it does |
| :-- | :-- |
| `cellrun` | Starts on a free port, workspace `~/CellRun`, opens your browser |
| `cellrun .` | Uses the **current folder** as the workspace (notebooks are saved there) |
| `cellrun --dir ./notes` | Uses `./notes` (relative to where you typed the command) |
| `cellrun --port 3456` | Uses a fixed port instead of an automatic one |
| `cellrun --no-open` | Does not open a browser; just prints the URL |
| `cellrun --help` / `--version` | Shows usage / the version |

Stop it with **Ctrl+C** in the terminal, or the **Quit server** button in the top bar of the home page (only shown when started with `cellrun`). Both stop the server completely.

### Optional double-click shortcuts

`scripts/shortcuts/` has plain-text templates you can read, copy and edit. Nothing installs or runs them for you, and none needs admin rights or `sudo`:

| File | Platform | Use |
| :-- | :-- | :-- |
| `cellrun.desktop` | Linux | Copy to `~/.local/share/applications/` for a menu entry |
| `CellRun.command` | macOS | Copy anywhere, `chmod +x CellRun.command` once, double-click |
| `start-cellrun.cmd`, `start-cellrun.ps1` | Windows | Double-click (`.cmd`) or run the PowerShell script |

**App window:** in Chrome or Edge, open the CellRun page and choose *Install page as app* / *Create shortcut > Open as window* to get a chrome-less window. It still needs `cellrun` running.

### What CellRun touches

- Listens on **`127.0.0.1` only**, never on your network. Every API request must carry a local Host, an Origin whose host *and port* match it, same-origin Fetch-Metadata and a custom client header, and pages check the Host too (this blocks DNS rebinding and other websites, whatever port was picked).
- **No telemetry and no external network calls.** The app loads nothing from a CDN and never contacts a server on its own.
- Each run compiles in its **own temporary directory** with a minimal environment, which is deleted afterwards.
- Notebooks are only written to your workspace folder (`~/CellRun` or the folder you pass), with **atomic saves** (temp file, fsync, rename) and a symlink-safe path check.
- It **never modifies your installed compilers** or their settings; it only runs them.

### Development

```bash
npm install
npm run dev     # http://localhost:3000
npm test
npm run build   # also stages dist/standalone (git-ignored)
```

Run the built app without installing the command: `node bin/cellrun.mjs --dir ./my-notes`.

Go builds share a cache in `<tmpdir>/cellrun-gocache<uid>` (a cold cache needs ~5 s to compile the standard library). It is used only by the `go build` step, never by the executed program, and is only trusted if it is a real directory (on Linux/macOS also owned by the server user with mode 0700; Windows has no mode bits); otherwise a slower per-run cache is used.

## Code editor

Code cells use **CodeMirror 6** with syntax highlighting for all eight languages and fuzzy autocomplete (`prn` suggests `printf`) fed by symbols defined in **any** cell (comments and strings are ignored), named imports, the standard headers/packages you import, and a curated stdlib/keyword list. It opens while you type or with `Ctrl+Space`; `Enter`/`Tab` accepts. No language server is involved.

`Ctrl+M L` toggles line numbers. The toolbar has **Vim** (off by default) and **Line #** toggles, remembered in a `cellrun_editor` cookie. With Vim on, `Esc` leaves Insert/Visual for Normal; `Esc` in Normal leaves to Cell Command mode. `Ctrl+M` chords and `Ctrl+/` keep working.

**Themes.** CellRun ships a dark theme (*anodized graphite bench*, the default) and a light theme (*archival lab paper*). The sun/moon button in the Home top bar and the notebook toolbar switches between them without a reload, and the choice is remembered in a `cellrun_theme` cookie that the server reads, so the first paint is already correct. CodeMirror switches its light/dark theme in place (cursor and undo history stay). Everything is drawn with system fonts and CSS only; nothing is fetched from the network.

**Line shortcuts** (code and Markdown cells): `Alt+Shift+Down` duplicates the line or selected lines below, `Ctrl+Shift+Down` / `Ctrl+Shift+Up` move them down / up.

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
npm run test:e2e                  # starts the standalone server (dist/standalone) on 127.0.0.1:3100, runs serially (workers: 1)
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
