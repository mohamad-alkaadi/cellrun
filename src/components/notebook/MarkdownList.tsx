import type { Block } from "@/lib/markdown/parse";
import MarkdownBlocks from "./MarkdownBlocks";
import MarkdownInlines from "./MarkdownInlines";

/** Renders a bullet, numbered or task list; nested lists and extra paragraphs sit inside their item. */
export default function MarkdownList({ block }: { block: Extract<Block, { kind: "list" }> }) {
  const Tag = block.ordered ? "ol" : "ul";
  return (
    <Tag start={block.ordered ? block.start : undefined} className={`space-y-1 pl-6 ${block.ordered ? "list-decimal" : "list-disc"}`}>
      {block.items.map((item, i) => (
        <li key={i} className={`whitespace-pre-wrap ${item.checked === null ? "" : "list-none -ml-5"}`}>
          {item.checked !== null && <input type="checkbox" checked={item.checked} readOnly disabled aria-label={item.checked ? "Done" : "Not done"} className="mr-2 accent-accent" />}
          <MarkdownInlines nodes={item.inlines} />
          {item.children.length > 0 && <MarkdownBlocks blocks={item.children} />}
        </li>
      ))}
    </Tag>
  );
}
