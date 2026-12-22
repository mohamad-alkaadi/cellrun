import type { Block } from "@/lib/markdown/parse";
import MarkdownInlines from "./MarkdownInlines";

const HEADING_SIZES = ["", "text-2xl", "text-xl", "text-lg", "text-base", "text-sm", "text-sm"];

/** Renders one block-level Markdown node. */
export default function MarkdownBlock({ block }: { block: Block }) {
  if (block.kind === "heading") {
    return (
      <p role="heading" aria-level={block.level} className={`font-display font-bold tracking-tight ${HEADING_SIZES[block.level]}`}>
        <MarkdownInlines nodes={block.inlines} />
      </p>
    );
  }
  if (block.kind === "list") {
    return (
      <ul className="list-disc pl-6">
        {block.items.map((item, i) => (
          <li key={i}>
            <MarkdownInlines nodes={item} />
          </li>
        ))}
      </ul>
    );
  }
  if (block.kind === "code") {
    return <pre className="overflow-x-auto rounded-[2px] border border-rule bg-well p-2 font-mono text-sm">{block.text}</pre>;
  }
  return (
    <p>
      <MarkdownInlines nodes={block.inlines} />
    </p>
  );
}
