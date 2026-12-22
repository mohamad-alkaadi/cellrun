import { tokenizeKeys } from "@/lib/shortcuts/keycaps";

/** Renders a shortcut label as tactile `<kbd>` keycaps; the text content still reads like the label. */
export default function KeyCaps({ keys }: { keys: string }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-0.5 gap-y-1">
      {tokenizeKeys(keys).map((token, i) =>
        token.kind === "key" ? (
          <kbd key={i} className="keycap">{token.text}</kbd>
        ) : (
          <span key={i} className="px-0.5 font-mono text-[11px] text-graphite">{token.text}</span>
        ),
      )}
    </span>
  );
}
