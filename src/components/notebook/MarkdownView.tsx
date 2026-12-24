import { parseMarkdown } from "@/lib/markdown/parse";
import MarkdownBlocks from "./MarkdownBlocks";

/** Safely renders Markdown source (no HTML injection, allowlisted links). */
export default function MarkdownView({ source }: { source: string }) {
  const blocks = parseMarkdown(source);
  if (blocks.length === 0) return <p className="text-graphite">Empty markdown cell</p>;
  return (
    <div className="break-words text-ink leading-relaxed">
      <MarkdownBlocks blocks={blocks} />
    </div>
  );
}
