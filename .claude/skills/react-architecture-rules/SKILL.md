---
name: react-architecture-rules
description: Enforce strict React architecture, Tailwind CSS styling, directory structure, and zero-useEffect rules whenever creating or editing frontend components, contexts, or pages.
---

# React Architecture & Craftsmanship Rules

When building or modifying any file under `src/`:

1. **No Vite:** Use Next.js App Router (or the project's configured non-Vite bundler).
2. **One Component Per File:** Never define helper sub-components inside another component file.
3. **Thin Root / Router (`App.jsx` or `layout.jsx`):** Strictly for provider composition and route/view switching. Zero business logic or local feature state.
4. **Directory Placement:**
   - `src/lib/<domain>/` — Pure logic, parsers, validators, API wrappers. Zero React imports.
   - `src/context/` — Focused `useContext` providers.
   - `src/components/<page>/` — Feature/page-specific UI components.
   - `src/components/common/<group>/` — Reusable primitives shared by 2+ features.
5. **Hooks Order:** Place all `useState` declarations at the very top of every component (immediately after `useContext`), before derived variables or event handlers.
6. **Zero `useEffect`:** Never import or use `useEffect`. Trigger API calls, keyboard shortcuts (`Shift+Enter`), saving, and loading inside event handlers, context actions, or React 19 `use()`.
7. **25-Line Logic Limit:** Keep every pure function, custom hook, and event handler at 25 lines or fewer (JSX `return` markup is exempt).
8. **2-Level Prop Drilling Cap:** Never pass props through more than 2 component levels. Lift shared state into `src/context/`.
9. **Styling:** Tailwind CSS utility classes only. Zero inline styles.
10. **Documentation:** Add concise English JSDoc (`@param`, `@returns`) to every exported `src/lib/` function and custom hook.
11. **Responsiveness:** Must work without horizontal overflow on Desktop (`>= 1024px`), Tablet (`768px–1023px`), and Mobile (`< 768px`).
