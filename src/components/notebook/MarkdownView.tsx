import { parseMarkdown } from "@/lib/markdown/parse";
import MarkdownBlock from "./MarkdownBlock";

/** Safely renders Markdown source (no HTML injection, allowlisted links). */
export default function MarkdownView({ source }: { source: string }) {
  const blocks = parseMarkdown(source);
  if (blocks.length === 0) return <p className="text-graphite">Empty markdown cell</p>;
  return (
    <div className="space-y-2 break-words text-ink leading-relaxed">
      {blocks.map((block, i) => (
        <MarkdownBlock key={i} block={block} />
      ))}
    </div>
  );
}
