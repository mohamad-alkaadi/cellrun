import type { Block } from "@/lib/markdown/parse";
import MarkdownBlock from "./MarkdownBlock";

/** Renders a sequence of Markdown blocks with even spacing (used at the top level and inside quotes and list items). */
export default function MarkdownBlocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="space-y-2">
      {blocks.map((block, i) => (
        <MarkdownBlock key={i} block={block} />
      ))}
    </div>
  );
}
