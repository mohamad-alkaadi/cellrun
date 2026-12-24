---
name: react-urls-redirects
description: Use when handling returnTo/next/redirect query parameters, navigate()/window.location, external links, URL parameters, window.open, or postMessage/iframes communication in a React app.
---

# URLs, redirects and cross-window messages

## Open redirects
After login, `navigate(searchParams.get("returnTo"))` or `window.location.href = returnTo` lets attackers send users from your trusted domain to a phishing page.
```ts
const ALLOWED_RETURN_PATHS = new Set(["/", "/account", "/orders", "/checkout"]);
export const safeReturnTo = (v: string | null): string => (v && ALLOWED_RETURN_PATHS.has(v) ? v : "/");

navigate(safeReturnTo(searchParams.get("returnTo")), { replace: true });
```
- `startsWith("/")` is not enough: `//evil.example` and `/\evil.example` go to another host.
- Use one shared helper for login, signup, MFA, logout and OAuth callback flows.
- For dynamic paths (`/orders/123`), match a strict regex like `/^\/orders\/\d+$/` instead of a prefix.

## Values from the URL are untrusted input
`useParams`, `useSearchParams` and `location.hash` are attacker-chosen. Validate them before use, render them as text only, never put them into `dangerouslySetInnerHTML`, `href` or `eval`, and don't send them to the API as trusted values.

## External links and windows
```tsx
<a href={safeHttpUrl(url)} target="_blank" rel="noopener noreferrer">…</a>
window.open(safeUrl, "_blank", "noopener,noreferrer");
```

## postMessage
```ts
window.addEventListener("message", (event) => {
  if (event.origin !== "https://widget.trusted.com") return; // exact origin
  const data = Schema.safeParse(event.data);                 // validate shape
  if (!data.success) return;
  // never eval or render as HTML
});
iframe.contentWindow?.postMessage(msg, "https://widget.trusted.com"); // never "*" for sensitive data
```

## Tokens in URLs
Remove one-time tokens (reset, magic link, OAuth code) from the address bar after reading them: `history.replaceState(null, "", location.pathname)`. Set `Referrer-Policy` at the host (react-csp-headers-hosting).

## SSRF note
If the app sends user-entered URLs to your backend to fetch (link previews, image import), the backend needs an exact-origin allowlist, disabled redirects and timeouts. React-side checks are not enough.
