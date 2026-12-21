import type { Inline } from "@/lib/markdown/parse";
import MarkdownInline from "./MarkdownInline";

/** Renders a sequence of inline Markdown nodes. */
export default function MarkdownInlines({ nodes }: { nodes: Inline[] }) {
  return (
    <>
      {nodes.map((node, i) => (
        <MarkdownInline key={i} node={node} />
      ))}
    </>
  );
}
