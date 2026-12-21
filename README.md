# CellRun

Local-first, Jupyter-style notebook runner for C, C++, Go, JavaScript and TypeScript (Phases 1–2).

```bash
npm install
npm run dev     # http://localhost:3000
npm test
npm run build
```

Requires `gcc` (C), `g++` (C++), `go` (Go) and Node 22.18+ (JavaScript/TypeScript) on the machine running the server.
Go builds share a cache in `<tmpdir>/cellrun-gocache<uid>` (a cold cache needs ~5 s to compile the standard library). It is used only by the `go build` step, never by the executed program, and is only trusted if it is a real directory owned by the server user with mode 0700; otherwise a slower per-run cache is used.

## Deploying to Vercel

The app builds with zero config (`next build`), so importing the repo into Vercel works as-is.
Things to know before you do:

- **The execute API runs arbitrary code on the server.** By default it only accepts requests whose
  Host is `localhost`, `127.0.0.1` or `[::1]`, so a Vercel deployment will answer 403. To allow your
  deployment's hostname, set the server-side env var `CELLRUN_ALLOWED_HOSTS` (comma-separated, e.g.
  `my-notebook.vercel.app`). Only do this for a private deployment (Vercel Deployment Protection / password),
  because anyone who can reach the URL can run code on it.
- Vercel's runtime has Node but normally no compilers; C, C++ and Go cells need local toolchains and will
  report `gcc` / `g++` / `go is not installed` there. JavaScript and TypeScript cells work (5 s run limit, route `maxDuration` is 30 s).
- Nothing is stored server-side: notebooks are saved and loaded as `.json` files in the browser.
