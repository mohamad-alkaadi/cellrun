---
name: react-api-calls-csrf-cors
description: Use when writing fetch/axios calls, API clients, React Query/SWR hooks, cookie-authenticated requests, CSRF tokens, or debugging CORS errors in a React app.
---

# API calls, CSRF and CORS from React

## One API client
```ts
// src/lib/api.ts
const API = import.meta.env.VITE_API_URL; // public URL, not a secret

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) headers.set("X-CSRF-Token", getCsrfToken());
  const res = await fetch(`${API}${path}`, { ...init, headers, credentials: "include", signal: init.signal ?? AbortSignal.timeout(15_000) });
  if (res.status === 401) { onUnauthenticated(); throw new Error("Unauthenticated"); }
  if (!res.ok) throw new ApiError(res.status);   // don't surface raw server messages
  return res.json() as Promise<T>;
}
```
- Only use `credentials: "include"` toward your own API origin.
- Always set timeouts, and abort requests on unmount.

## Don't send trusted values
Send IDs and user choices, never authority:
```ts
// BAD
api("/checkout", { method: "POST", body: JSON.stringify({ items, totalCents, discountCents, userId }) });
// GOOD: the server computes price and total and knows the user from the session
api("/checkout", { method: "POST", body: JSON.stringify({ items: items.map(i => ({ productId: i.id, quantity: i.qty })), promoCode }) });
```
Hidden inputs, disabled fields and client-computed totals can all be edited in DevTools.

## CSRF (cookie-based auth)
A hostile site can make the browser send requests with your cookies.
- Server: SameSite cookies, an Origin check on unsafe methods, and a CSRF token.
- React: get the token from the API (e.g. `GET /api/csrf` or a non-httpOnly `csrf` cookie) and send it as a header on every POST/PUT/PATCH/DELETE (as above). Never change state with GET.
- XSS can read CSRF tokens, so fix XSS too.

## CORS: what it is and isn't
- CORS lets a **server** say which browser origins may **read** its responses. It is not authentication; curl ignores it.
- Fix CORS errors on the **server** with an exact allowlist of your frontend origin(s). Never "fix" them by reflecting any Origin together with `Access-Control-Allow-Credentials: true`. That lets every website read your users' data.
- Simplest option: serve the SPA and the API on the same origin (dev proxy in `vite.config.ts`, reverse proxy in prod). Then no CORS is needed.
- Don't use public "CORS proxy" services for authenticated calls.

## Authorization is the server's job
Changing `/orders/5` to `/orders/6` in the browser must get a 404 from the API. React can't prevent IDOR.
