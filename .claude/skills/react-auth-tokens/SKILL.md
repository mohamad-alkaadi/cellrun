---
name: react-auth-tokens
description: Use when implementing login/logout UI, storing auth tokens or session state, protected routes, role-based UI, re-authentication prompts, MFA/passkey/WebAuthn browser flows, or OAuth/OIDC login in a React single-page app.
---

# Authentication in a React SPA

## Where credentials live
- **Best: httpOnly, Secure, SameSite session cookie set by your server** (or a backend-for-frontend). JavaScript can't read it, so XSS can't steal it.
- **Avoid `localStorage`/`sessionStorage` for tokens.** Any XSS or malicious dependency can read them.
- If you must hold an access token in JS: keep it in memory only (React state/closure), short-lived, with refresh done via an httpOnly cookie endpoint.
- Never put tokens or session IDs in URLs (history, logs, Referer leaks).

## Route guards are UX, not security
```tsx
function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  return user ? children : <Navigate to={`/login?returnTo=${encodeURIComponent(location.pathname)}`} replace />;
}
```
This only hides screens. The API must check the session and the permission on every request. The same applies to role-based UI: `{user.role === "admin" && <AdminButton/>}` hides a button and enforces nothing.

## Load the user from the server
Get the current user from `GET /api/me` (cookie auth). Don't trust a role decoded from a JWT in the browser for anything beyond display, and never treat a decoded token as validated.

## Logout
Call `POST /api/logout` so the server revokes the session, then clear client state (query caches, stores). Only deleting a client-side token leaves the server session valid.

## Sensitive actions
For email, password or MFA changes, payment methods, or recovery codes, ask for the current password (or a passkey) in the form and send it with the request. The server verifies it. Show the same message for missing and wrong password.

## Login and reset UX that doesn't leak accounts
- Login error: "Invalid email or password", not "No account with that email".
- Reset request: always "If an account exists for that email, we'll send a reset link shortly."
- Reset page: read the token from the URL, send it to the API, then remove it from the URL with `history.replaceState`. Don't send that URL to analytics.
- Normalize emails the same way the backend does (`trim().toLowerCase()`) if you show or compare them.

## MFA in the browser
- TOTP: a numeric input with `autoComplete="one-time-code"` and `inputMode="numeric"`. All verification and rate limiting happens on the server.
- Passkeys/security keys: use `@simplewebauthn/browser` (`startAuthentication`/`startRegistration`) with options from your server. The server verifies challenge, origin and RP ID. Never "verify" in the browser.
- Backup codes: show once, and offer download/copy into a password manager.

## OAuth / OIDC in an SPA
- Use Authorization Code + **PKCE** through a maintained library (e.g. `oidc-client-ts`, your IdP's SDK), or better, let the backend handle the flow (BFF) and give the SPA a cookie session.
- Check `state`, and `nonce` for OIDC. Never use the implicit flow.
- Request minimum scopes. Never ask for the user's IdP password in your UI.
