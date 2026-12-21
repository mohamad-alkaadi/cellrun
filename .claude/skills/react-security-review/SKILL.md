---
name: react-security-review
description: Entry point for security in a React (TypeScript) single-page app. Use before writing or reviewing components, auth, API calls, forms, routing, env vars, build or hosting config, or when asked to audit or harden a React app.
---

# React app security review

## Mental model
- **The browser belongs to the user, so it is attacker-controlled.** Anything in your React app can be read, changed or skipped: route guards, hidden buttons, disabled inputs, client validation, role checks and JS variables. Attackers can call your API directly with curl.
- **Real security lives on the server.** React only provides UX plus a few browser defenses (escaping, CSP, cookie handling). Every permission, price, role and ownership check must also exist in the API.
- **Everything shipped is public**: the JS bundle, source maps, `VITE_*`/`REACT_APP_*` env vars, `public/`, API responses (even fields you don't render).
- Least privilege, deny by default, exact-match allowlists, mature libraries.

## Threat model per feature
At each trust boundary (user → React, React → API, third-party scripts/iframes → your page), ask STRIDE: Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege.

## Skill map
| Topic | Skill |
|---|---|
| XSS, dangerous rendering | react-xss-safe-rendering |
| Login state, tokens, MFA/passkeys/OAuth in the browser | react-auth-tokens |
| fetch/axios, cookies, CSRF, CORS | react-api-calls-csrf-cors |
| Forms, validation, uploads | react-forms-validation |
| Redirects, URLs, postMessage | react-urls-redirects |
| Env vars, secrets | react-secrets-env |
| CSP, headers, hosting, iframes | react-csp-headers-hosting |
| Leaking data, errors, logging | react-data-exposure-errors |
| npm, CI | react-dependencies-supply-chain |
| AI/LLM features | react-ai-features |

## Diff checklist
- [ ] No `dangerouslySetInnerHTML` without DOMPurify; user URLs restricted to http(s)
- [ ] No tokens in localStorage/sessionStorage; httpOnly cookies preferred
- [ ] Route guards and hidden buttons are backed by server-side checks
- [ ] No price/role/userId/discount sent to the API as a trusted value
- [ ] No secrets in `VITE_*`/`REACT_APP_*` or source
- [ ] Redirect targets (`returnTo`) from an allowlist
- [ ] `postMessage` listeners check `event.origin`
- [ ] CSP and security headers set at the host; no `'unsafe-inline'` scripts
- [ ] Production source maps not public (unless intended)
- [ ] Errors shown to users are generic; no PII/tokens in console or error tracking
- [ ] `npm audit --audit-level=high` clean
