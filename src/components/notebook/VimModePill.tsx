import type { VimMode } from "@/lib/editor/vim";

/** Tiny mode badge (NORMAL / INSERT / VISUAL) shown only while Vim is active. */
export default function VimModePill({ mode }: { mode: VimMode }) {
  return (
    <span
      role="status"
      aria-label="Vim mode"
      className="pointer-events-none absolute z-[400] right-2 bottom-2 rounded-[2px] bg-accent px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-on-accent"
    >
      {mode.toUpperCase()}
    </span>
  );
}
