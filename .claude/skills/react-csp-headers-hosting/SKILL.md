---
name: react-csp-headers-hosting
description: Use when deploying a React SPA (Netlify, Vercel, Cloudflare Pages, S3/CloudFront, Nginx), configuring Content Security Policy and security headers, source maps, the public folder, embedding iframes, or adding third-party scripts.
---

# CSP, headers and hosting for a React SPA

Set headers at the host or CDN (a `<meta>` CSP can't set `frame-ancestors` and is weaker).

## Baseline headers
```
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https:; connect-src 'self' https://api.example.com; font-src 'self'; frame-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
X-Frame-Options: DENY
Permissions-Policy: camera=(), microphone=(), geolocation=()
Strict-Transport-Security: max-age=31536000; includeSubDomains
```
- **No `'unsafe-inline'` or `'unsafe-eval'` in `script-src`.** Vite production builds don't need them. Move inline scripts (analytics snippets, theme scripts) into files, or use a hash (`'sha256-…'`) for one fixed inline script.
- Many CSS-in-JS libraries need `style-src 'unsafe-inline'` or a nonce. Prefer static CSS (CSS Modules, Tailwind) so styles can stay `'self'`.
- `connect-src` lists only the APIs you call.
- `frame-ancestors 'none'` blocks clickjacking (use `'self'` if you frame yourself).
- Roll out with `Content-Security-Policy-Report-Only` first.
- HSTS only when HTTPS is fully working, and `includeSubDomains` only if every subdomain is HTTPS.

Example for Netlify `public/_headers`:
```
/*
  Content-Security-Policy: default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
```
(Vercel: `vercel.json` "headers"; Nginx: `add_header ... always;`; CloudFront: response headers policy.)

## public/ and build output
- Everything in `public/` and `dist/` is public. No config JSON with internal URLs or keys, no backups, no `.env`.
- Source maps: `build.sourcemap: false` in Vite, or `"hidden"` and upload them only to your error tracker.
- Don't deploy dev servers (`vite dev`) to production.

## Embedding iframes
```tsx
<iframe src="https://widget.partner.com" sandbox="allow-scripts allow-forms" title="Widget" referrerPolicy="strict-origin-when-cross-origin" />
```
Grant the minimum sandbox tokens. Never combine `allow-scripts` with `allow-same-origin` for untrusted content served from your own origin.

## Third-party scripts
Every script tag gets full access to your page and users. Prefer npm packages bundled at build time or self-hosted files. If you load from a CDN, pin the version and add `integrity="sha384-…" crossorigin="anonymous"` (SRI), and allowlist the host in CSP. Keep tag managers to a minimum.
