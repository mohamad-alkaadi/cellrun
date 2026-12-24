---
name: react-secrets-env
description: Use when adding environment variables, API keys, third-party SDK keys or .env files to a React app (Vite VITE_*, CRA REACT_APP_*), or when a secret may be in the bundle or git history.
---

# Secrets in a React app

## A React app cannot keep secrets
Every `VITE_*` (Vite) or `REACT_APP_*` (CRA) variable is inlined into the JS bundle at build time and readable by anyone. Same for any string in your source.

| OK in the frontend | Never in the frontend |
|---|---|
| Public API base URL | Secret API keys (OpenAI, Stripe secret, SendGrid…) |
| Publishable keys (Stripe `pk_`, Firebase web config, Maps keys restricted by referrer) | DB credentials, JWT/HMAC signing keys, webhook secrets |
| Feature flags, analytics IDs | OAuth client secrets, admin tokens |

Anything secret goes behind your own backend endpoint, which authenticates the user, rate-limits, and calls the third party server-side.

Restrict "public" keys at the provider: HTTP referrer/domain restrictions, minimal scopes, quotas.

## Validate config at startup
```ts
// src/config.ts
const Env = z.object({ VITE_API_URL: z.string().url(), VITE_SENTRY_DSN: z.string().optional() });
export const config = Env.parse(import.meta.env);
```

## Files
`.gitignore`:
```
.env*
!.env.example
```
Commit `.env.example` with placeholders. Check with `git check-ignore .env.local`.

## If a secret leaked
If a secret was committed, or shipped in a deployed bundle (even briefly), **rotate or revoke it first**. Then move it server-side and check git history, CI logs and CDN caches. Deleting the line doesn't help: copies already exist.

## Also
- Add secret scanning (gitleaks, GitHub push protection).
- Don't log tokens or config to the console.
- Preview/staging builds use their own non-production keys.
