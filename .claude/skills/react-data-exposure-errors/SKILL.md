---
name: react-data-exposure-errors
description: Use when deciding what data the API sends to the React app, handling errors and error boundaries, showing error messages, or adding logging/error tracking (Sentry, LogRocket, analytics) in a React app.
---

# Data exposure, errors and logging in React

## Hiding a field isn't protecting it
If the API response contains `costPrice`, `internalNotes`, `passwordHash` or other users' emails, anyone can see it in DevTools even if the component never renders it.
- The API must return explicit response shapes (DTOs) with only the fields this user may see.
- Type the client with those DTOs, not with database models:
```ts
type ProductResponse = { id: number; name: string; description: string; imagePath: string; priceCents: number };
```
- Don't fetch "everything" and filter in React (e.g. all orders, then `filter(o => o.userId === me.id)`).

## Errors
- Show users a generic message plus a next step: "Something went wrong. Please try again, or contact support if it continues." Don't render raw server messages, stack traces or SQL errors. Include a request ID or digest if the API provides one.
- Use error boundaries (`react-error-boundary`) around routes so one crash doesn't expose a broken state.
- Handle expected cases deliberately: 401 → login, 403 → "no access", 404 → not found, 429 → "too many attempts, try later", 400 → field errors.

## Console and storage
- No `console.log` of tokens, user objects or API responses in production. Strip them in the build (e.g. esbuild `drop: ["console", "debugger"]`).
- Don't cache sensitive data in `localStorage`/IndexedDB. Clear query caches and stores on logout.

## Error tracking and analytics
- Turn off session replay, input capture or request-body capture for sensitive pages, or mask inputs.
- Scrub in `beforeSend`: tokens, emails, addresses, URLs with query parameters (reset tokens, `code=`, `state=`).
- Identify users by ID, not email.
- Keep the tracking DSN (public) separate from any auth token (secret, server-only).
