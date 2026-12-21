import type { TextareaHTMLAttributes } from "react";

/** Monospace textarea used for code and Markdown source. */
export default function CodeTextArea({ className = "", value, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const rows = Math.max(3, String(value ?? "").split("\n").length + 1);
  return (
    <textarea
      value={value}
      rows={rows}
      spellCheck={false}
      className={`block w-full resize-y rounded-md bg-slate-900 p-3 font-mono text-sm text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${className}`}
      {...rest}
    />
  );
}
