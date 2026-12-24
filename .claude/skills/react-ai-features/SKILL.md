---
name: react-ai-features
description: Use when adding chat, AI assistants or LLM-powered features to a React app - calling model APIs, streaming responses, rendering model output, or tool/function calling.
---

# AI / LLM features in React

## Never call the model provider from the browser with your key
An API key in React is public (react-secrets-env). The React app calls **your** backend endpoint. The backend authenticates the user, rate-limits, applies a cost quota, holds the key, and calls the model.

## Prompt injection is a backend design problem
Text in the user's message, or in documents and web pages the model reads, can override instructions. The backend must:
- send system instructions and user text as separate message roles (never one concatenated string)
- give the model only the tools the feature needs, each with narrow inputs and fixed limits
- bind the user's identity in code (the model never chooses which user's data it touches)
- keep refunds, emails and deletes out of the model's reach, or require human confirmation

From React, send only the user's new message (and a conversation ID). Don't let the client send `system` or `assistant` messages the server will trust.

## Model output is untrusted
```tsx
import ReactMarkdown from "react-markdown";
<ReactMarkdown
  components={{
    a: ({ href, children }) => <a href={safeHttpUrl(href ?? "")} target="_blank" rel="noopener noreferrer nofollow">{children}</a>,
    img: () => null, // block auto-loading images (data exfiltration via image URLs)
  }}
>
  {message.content}
</ReactMarkdown>
```
- No `dangerouslySetInnerHTML` with model output, no `rehype-raw`.
- Never `eval` or run model-generated code in the page.
- Never navigate or redirect to a model-suggested URL automatically.
- Ask for confirmation before any action the model proposes (send, delete, pay).

## Abuse
Disable the send button while streaming, debounce, and show 429 messages nicely. Real limits are enforced server-side.
