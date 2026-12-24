import Button from "@/components/common/buttons/Button";
import type { FormatAction } from "@/lib/markdown/format";
import { TOOLS } from "@/lib/markdown/tools";

/** Formatting buttons above a Markdown cell's source; they edit the textarea through `onAction`. */
export default function MarkdownToolbar({ onAction }: { onAction: (action: FormatAction) => void }) {
  return (
    <div role="toolbar" aria-label="Markdown formatting" className="flex flex-wrap items-center gap-1">
      {TOOLS.map((tool) => (
        <Button
          key={tool.action}
          variant="ghost"
          aria-label={tool.label}
          title={tool.hint}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onAction(tool.action)}
          className="min-w-8 px-2 py-1 font-mono text-xs"
        >
          {tool.glyph}
        </Button>
      ))}
    </div>
  );
}
