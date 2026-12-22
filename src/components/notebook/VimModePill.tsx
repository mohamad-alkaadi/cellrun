import type { VimMode } from "@/lib/editor/vim";

/** Tiny mode badge (NORMAL / INSERT / VISUAL) shown only while Vim is active. */
export default function VimModePill({ mode }: { mode: VimMode }) {
  return (
    <span
      role="status"
      aria-label="Vim mode"
      className="pointer-events-none absolute right-2 bottom-2 rounded bg-indigo-500/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wide text-white"
    >
      {mode.toUpperCase()}
    </span>
  );
}
