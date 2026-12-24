# CLAUDE.md — CellRun (Local Multi-Language Notebook Runner)

## 1. Overview & Tech Stack
A lightweight, local-first Jupyter-style notebook app for running **C, C++, C#, Rust, Go, JavaScript, and TypeScript** natively on the local machine via a web UI.

- **Frontend:** React (using **Next.js** App Router — **NO Vite**), Tailwind CSS utility classes only (no inline styles).
- **Backend / Local Runner:** Node.js (or Go) local API exposing a unified `LanguageRunner` adapter interface.
- **Execution Model:** Rolling rebuild (`cells 1..N`) for compiled languages (`gcc`, `g++`, `dotnet run`, `rustc`, `go run`) and sequential execution for `node` / `bun` / `deno` (JS/TS). Users write code directly in cells without needing to manually write `int main()` / `fn main()`.
- **No `useEffect` Rule:** Zero `useEffect` hooks anywhere in the frontend. Handle all API calls, keyboard shortcuts (`Shift+Enter`), saving, and loading inside event handlers, context actions, or React 19 `use()`.

---

## 2. Directory Architecture
- `src/lib/<domain>/` — Pure business logic, code cell parsers/mergers (hoisting `#include`, `import`, `use`, `struct`, `fn`), validators, and thin API wrappers. Zero React imports.
- `src/context/` — Focused React Context providers (`useContext`) for cross-component domain state (notebook state, execution queue, language selection).
- `src/components/<page>/` — Page-specific UI components grouped by route or feature view (e.g., `notebook/`, `dashboard/`).
- `src/components/common/<group>/` — Reusable UI primitives shared across two or more pages/features (e.g., `buttons/`, `editors/`, `modals/`).
- `tests/<domain>/` — Unit and integration tests mirroring `lib/`, `context/`, and `components/`.
- `.claude/skills/` — Local Claude Code skills (from `react-security-skills.zip`).

---

## 3. Non-Negotiable Code Craftsmanship Rules
1. **One Component Per File:** Never define helper sub-components inside another component file. Split every distinct UI block into its own file.
2. **Thin Root / Router (`App.jsx` or root layout):** Keep the root layout strictly for top-level provider composition and route/view switching—never business logic or local feature state.
3. **`useState` at the Very Top:** Place all `useState` declarations at the top of every component (immediately after `useContext` calls), before derived variables or event handlers.
4. **No `useEffect`:** Never use `useEffect`. Trigger fetches, saves, and keyboard shortcuts via event handlers, context actions, or React 19 `use()`.
5. **25-Line Logic Limit:** Keep every pure function, custom hook, and event handler at **25 lines or fewer**. Break complex workflows into small, single-purpose helper functions in `lib/`. *(Declarative JSX `return` markup is exempt.)*
6. **2-Level Prop Drilling Cap:** Never pass props through more than **2 component levels**. Lift shared state into a focused `useContext` provider under `context/`.
7. **English JSDoc Comments:** Document every exported `lib/` function and custom hook with concise English JSDoc (`@param`, `@returns`).
8. **Responsive Viewports:** Every UI view must work cleanly without horizontal overflow across Desktop (`>= 1024px`), Tablet (`768px–1023px`), and Compact/Mobile (`< 768px`) viewports.
9. **Strict Scope Discipline:** Never add unrequested features, delete existing functionality, or alter unrelated files.

---

## 4. Security Skills Integration (`react-security-skills`)
This project uses all 11 skills from `react-security-skills`, unzipped at the project root so they reside in `.claude/skills/<skill-name>/SKILL.md` (alongside your custom CellRun skills).

Claude Code must apply the relevant skill(s) automatically whenever working on matching code, and honor explicit requests (e.g., `"use react-security-review to check this component"`):

| Skill | When to Apply in CellRun |
| :--- | :--- |
| `react-security-review` | Entry point: mental model, skill map, and overall security review checklist |
| `react-xss-safe-rendering` | Rendering Markdown/HTML cell outputs, code previews, `dangerouslySetInnerHTML`, URL validation, DOM sinks, JSON in script tags |
| `react-auth-tokens` | Cookies vs `localStorage`, route guards, logout, re-auth, MFA/passkeys, OAuth PKCE (if auth is added) |
| `react-api-calls-csrf-cors` | Frontend-to-runner API client, trusted values, CSRF headers, CORS configuration |
| `react-forms-validation` | Client vs server validation, cell/language inputs, rich text, notebook file uploads/imports |
| `react-urls-redirects` | `returnTo` allowlists, URL params, `postMessage`, tokens in URLs |
| `react-secrets-env` | Public env var exposure (`NEXT_PUBLIC_` / `VITE_` / `REACT_APP_`), config validation, preventing leaked secrets |
| `react-csp-headers-hosting` | CSP, security headers, source maps, iframes, third-party scripts |
| `react-data-exposure-errors` | DTOs, error boundaries, `console` output, scrubbing sensitive paths/env details from compiler error responses |
| `react-dependencies-supply-chain` | `npm` hygiene, audits, pinned CI dependencies |
| `react-ai-features` | Backend-only model keys, prompt injection protection, safely rendering AI-generated output (if AI features are added) |

**Notebook-Specific Priority:** Before finalizing any API route that executes local compilers/code, handles file paths for saving/loading notebooks, or renders user-provided Markdown/HTML cell outputs, always cross-check with `react-security-review` plus the matching skill above.
---

## 5. Build Workflow & Runner Architecture
1. **Design `LanguageRunner` Adapters (`src/lib/runners/`):**
   - Implement a shared contract accepting `{ language, cellsUpToN }` and returning `{ stdout, stderr, exitCode, generatedSource }`.
   - Start with `c` and `javascript`/`typescript`, then plug in `cpp`, `go`, `rust`, and `csharp`.
2. **Build State Contexts (`src/context/`):**
   - Keep `NotebookContext` focused on cell CRUD, reordering, and active language.
   - Keep `ExecutionContext` focused on running cells, storing output/errors, and toggling the "View generated source" panel.
3. **Build UI Components (`src/components/`):**
   - Place all `useState` calls at the **very top** of every component (right after `useContext`).
   - Keep event handlers and custom hooks at **25 lines or fewer**.
   - Extract any repeated UI pattern into `src/components/common/<group>/`.
   - Use Tailwind CSS utility classes only (no inline styles).
4. **Write Tests & Run Full Regression Gate (`tests/`):**
   - Write automated unit and integration tests under `tests/<domain>/` covering all new `lib/` functions (especially cell hoisting/merging logic), state transitions, and user interactions.
   - **Mandatory Gate:** Before finishing any task or committing, run `npm test` (the **entire** test suite, not just new tests) AND `npm run build`.
   - Do NOT finish or commit until 100% of old and new tests pass with zero build errors.
