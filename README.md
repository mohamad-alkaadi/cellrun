# CellRun

Local-first, Jupyter-style notebook runner for C, JavaScript and TypeScript (Phase 1).

```bash
npm install
npm run dev     # http://localhost:3000
npm test
npm run build
```

Requires `gcc` (for C) and Node 22.18+ (for TypeScript) on the machine running the server.

## Deploying to Vercel

The app builds with zero config (`next build`), so importing the repo into Vercel works as-is.
Things to know before you do:

- **The execute API runs arbitrary code on the server.** By default it only accepts requests whose
  Host is `localhost`, `127.0.0.1` or `[::1]`, so a Vercel deployment will answer 403. To allow your
  deployment's hostname, set the server-side env var `CELLRUN_ALLOWED_HOSTS` (comma-separated, e.g.
  `my-notebook.vercel.app`). Only do this for a private deployment (Vercel Deployment Protection / password),
  because anyone who can reach the URL can run code on it.
- Vercel's runtime has Node but normally no `gcc`; C cells will report `gcc is not installed` there.
  JavaScript and TypeScript cells work (5 s run limit, route `maxDuration` is 30 s).
- Nothing is stored server-side: notebooks are saved and loaded as `.json` files in the browser.
