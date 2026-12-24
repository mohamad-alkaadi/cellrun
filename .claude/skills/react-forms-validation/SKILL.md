---
name: react-forms-validation
description: Use when building forms, input validation (zod, react-hook-form, HTML attributes), number/quantity inputs, rich-text editors, or file upload UI in a React app.
---

# Forms and validation in React

## Client validation is UX only
`required`, `pattern`, `maxLength`, react-hook-form and zod in the browser all help honest users. Attackers skip them, so the API must validate the same rules and reject bad input with a 400. Share one zod schema between client and server when you can.

```ts
export const ProfileSchema = z.object({
  username: z.string().trim().regex(/^[a-zA-Z0-9]{3,20}$/, "3–20 letters or digits"),
  bio: z.string().trim().max(280),
  website: z.string().url().max(200).optional().or(z.literal("")),
}).strict();
```

## Reject, don't silently "fix"
Show an error rather than quietly stripping characters into a username the user never typed. Trimming outer whitespace is fine.

## Numbers
`Number("1e1") === 10`, `Number("") === 0`. Validate the string first:
```ts
const qty = /^(0|[1-9]\d?)$/.test(raw) ? Number(raw) : undefined; // 0–99
```

## Rich text
Use an editor that outputs a structured format or limited HTML. Sanitize before display (DOMPurify) and on the server before storage, using the same tag allowlist (e.g. b, i, em, strong). Validate, then sanitize, then check it's not empty.

## File uploads (client side)
```tsx
<input type="file" accept="image/png,image/jpeg,application/pdf" onChange={e => {
  const f = e.target.files?.[0];
  if (f && f.size > 5 * 1024 * 1024) setError("Max 5 MB");
}} />
```
`accept`, `file.type` and `file.name` are hints the attacker controls. The server must check size, read magic bytes, generate its own filename and store privately. Never display an uploaded file's name with `dangerouslySetInnerHTML`. Don't render user-uploaded SVG inline.

## Mass assignment
Send only the editable fields, and expect the server to allowlist them too. Never post the whole user object back (`{...user, bio}` can carry `role`).

## Honeypot for bot-prone forms
```tsx
<label hidden>Leave this field blank<input name="companyWebsite" type="text" tabIndex={-1} autoComplete="off" /></label>
```
The server rejects the request when this field is filled. If you use a CAPTCHA widget, the token must be verified **server-side**.

## Sensitive inputs
Use `type="password"` and `autoComplete="current-password"`/`"new-password"` so password managers work, and allow paste. Don't add composition rules; length matters more.
