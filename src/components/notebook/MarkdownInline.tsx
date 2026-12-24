import type { Inline } from "@/lib/markdown/parse";
import MarkdownInlines from "./MarkdownInlines";

/** Renders one inline Markdown node as React elements (never raw HTML). */
export default function MarkdownInline({ node }: { node: Inline }) {
  switch (node.kind) {
    case "code":
      return <code className="rounded-[2px] bg-well px-1 font-mono text-[0.85em]">{node.text}</code>;
    case "strong":
      return <strong><MarkdownInlines nodes={node.children} /></strong>;
    case "em":
      return <em><MarkdownInlines nodes={node.children} /></em>;
    case "del":
      return <del className="text-graphite"><MarkdownInlines nodes={node.children} /></del>;
    case "br":
      return <br />;
    case "link":
      return (
        <a href={node.href} target="_blank" rel="noopener noreferrer" className="text-ink underline decoration-accent decoration-2 underline-offset-2 hover:text-accent">
          <MarkdownInlines nodes={node.children} />
        </a>
      );
    default:
      return <>{node.text}</>;
  }
}
