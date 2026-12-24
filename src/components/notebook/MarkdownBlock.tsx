import type { Block } from "@/lib/markdown/parse";
import MarkdownBlocks from "./MarkdownBlocks";
import MarkdownInlines from "./MarkdownInlines";
import MarkdownList from "./MarkdownList";
import MarkdownTable from "./MarkdownTable";

const HEADING_SIZES = ["", "text-3xl", "text-2xl", "text-xl", "text-lg", "text-base", "text-sm"];

/** Renders one block-level Markdown node. Spaces and line breaks of paragraphs are kept as written. */
export default function MarkdownBlock({ block }: { block: Block }) {
  switch (block.kind) {
    case "heading":
      return (
        <p role="heading" aria-level={block.level} className={`font-display font-bold tracking-tight ${HEADING_SIZES[block.level]}`}>
          <MarkdownInlines nodes={block.inlines} />
        </p>
      );
    case "list":
      return <MarkdownList block={block} />;
    case "table":
      return <MarkdownTable block={block} />;
    case "quote":
      return (
        <blockquote className="border-l-[3px] border-rule pl-3 text-graphite">
          <MarkdownBlocks blocks={block.blocks} />
        </blockquote>
      );
    case "code":
      return <pre data-lang={block.lang || undefined} className="overflow-x-auto rounded-[2px] border border-rule bg-well p-2 font-mono text-sm">{block.text}</pre>;
    case "hr":
      return <hr className="border-rule" />;
    default:
      return (
        <p className="whitespace-pre-wrap">
          <MarkdownInlines nodes={block.inlines} />
        </p>
      );
  }
}
