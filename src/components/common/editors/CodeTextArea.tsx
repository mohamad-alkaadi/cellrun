import type { ComponentProps } from "react";

/** Monospace textarea used for code and Markdown source. */
export default function CodeTextArea({ className = "", value, ...rest }: ComponentProps<"textarea">) {
  const rows = Math.max(3, String(value ?? "").split("\n").length + 1);
  return (
    <textarea
      value={value}
      rows={rows}
      spellCheck={false}
      className={`block w-full resize-y rounded-[2px] border border-rule bg-sheet p-3 font-mono text-[13px] leading-relaxed text-ink focus:outline-none focus-visible:border-accent ${className}`}
      {...rest}
    />
  );
}
