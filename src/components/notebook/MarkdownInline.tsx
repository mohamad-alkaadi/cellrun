import type { Inline } from "@/lib/markdown/parse";

/** Renders one inline Markdown node as React elements (never raw HTML). */
export default function MarkdownInline({ node }: { node: Inline }) {
  switch (node.kind) {
    case "code":
      return <code className="rounded-[2px] bg-well px-1 font-mono text-[0.85em]">{node.text}</code>;
    case "strong":
      return <strong>{node.text}</strong>;
    case "em":
      return <em>{node.text}</em>;
    case "link":
      return (
        <a href={node.href} target="_blank" rel="noopener noreferrer" className="text-ink underline decoration-accent decoration-2 underline-offset-2 hover:text-accent">
          {node.text}
        </a>
      );
    default:
      return <>{node.text}</>;
  }
}
