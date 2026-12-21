import type { Inline } from "@/lib/markdown/parse";

/** Renders one inline Markdown node as React elements (never raw HTML). */
export default function MarkdownInline({ node }: { node: Inline }) {
  switch (node.kind) {
    case "code":
      return <code className="rounded bg-slate-200 px-1 font-mono text-sm">{node.text}</code>;
    case "strong":
      return <strong>{node.text}</strong>;
    case "em":
      return <em>{node.text}</em>;
    case "link":
      return (
        <a href={node.href} target="_blank" rel="noopener noreferrer" className="text-indigo-700 underline">
          {node.text}
        </a>
      );
    default:
      return <>{node.text}</>;
  }
}
