import type { Block } from "@/lib/markdown/parse";
import MarkdownInlines from "./MarkdownInlines";

const ALIGN = { left: "text-left", center: "text-center", right: "text-right" } as const;

/** Renders a GitHub-style table inside a horizontally scrollable wrapper (no page overflow on small screens). */
export default function MarkdownTable({ block }: { block: Extract<Block, { kind: "table" }> }) {
  const cell = (i: number) => `border border-rule px-2 py-1 ${block.align[i] ? ALIGN[block.align[i]!] : ""}`;
  return (
    <div className="overflow-x-auto">
      <table className="border-collapse text-sm">
        <thead className="bg-well">
          <tr>
            {block.head.map((c, i) => (
              <th key={i} className={cell(i)}><MarkdownInlines nodes={c} /></th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, r) => (
            <tr key={r}>
              {row.map((c, i) => (
                <td key={i} className={cell(i)}><MarkdownInlines nodes={c} /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
