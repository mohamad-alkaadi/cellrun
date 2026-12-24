---
name: react-xss-safe-rendering
description: Use when rendering user-generated content, HTML, Markdown, rich text, links/URLs, JSON-LD or third-party content in React, or when touching dangerouslySetInnerHTML, innerHTML, refs that write to the DOM, or values from location/hash/searchParams.
---

# XSS-safe rendering in React

XSS = user-controlled data becomes code running in your page. It can read the page, call your API as the user and read CSRF tokens or localStorage.
Variants: **reflected** (search param shown on the page), **stored** (reviews, bios), **DOM-based** (JS reads `location.hash`/`searchParams`/`postMessage` and writes it to the DOM).

## Safe by default
React escapes text children and attribute values:
```tsx
<p>{review.body}</p>
<input defaultValue={query} />
```

## Escape hatches (where XSS happens)
### dangerouslySetInnerHTML
Only with sanitized HTML and a small allowlist:
```tsx
import DOMPurify from "dompurify";
const clean = DOMPurify.sanitize(html, { ALLOWED_TAGS: ["b", "i", "em", "strong", "p", "a"], ALLOWED_ATTR: ["href"] });
<div dangerouslySetInnerHTML={{ __html: clean }} />
```
For Markdown use `react-markdown` without `rehype-raw` (renders to React elements, not HTML).

### URLs in href/src/action/formAction
Not every React version blocks `javascript:` URLs, so validate them yourself:
```ts
export function safeHttpUrl(raw: string): string | undefined {
  try {
    const u = new URL(raw, window.location.origin);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : undefined;
  } catch { return undefined; }
}
<a href={safeHttpUrl(user.website) ?? "#"} target="_blank" rel="noopener noreferrer nofollow">Website</a>
```

### Direct DOM writes
Never use `ref.current.innerHTML = x`, `insertAdjacentHTML`, `document.write`, `eval`, `new Function`, `setTimeout("string")`, or jQuery `.html()` with untrusted data. Use `textContent` or React state.

### JSON inside script tags
```tsx
const json = JSON.stringify(data).replace(/</g, "\\u003c");
<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
```

### Other risky spots
- Spreading untrusted objects as props (`<div {...userProps}>`) lets attackers set `dangerouslySetInnerHTML`, `href` and event handlers.
- User values in `style` (CSS)
- Rendering uploaded SVG inline
- `iframe srcDoc` with user content

## Test payloads
`"><img src=x onerror=alert(1)>` in text fields, and `javascript:alert(1)` in URL fields. Both must stay inert.

## Defense in depth
Use a strict CSP without `'unsafe-inline'` (react-csp-headers-hosting), keep tokens in httpOnly cookies (not localStorage), and escape on the server for server-rendered HTML and emails.
