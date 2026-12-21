import { useShortcuts } from "@/context/ShortcutContext";

/** Small "Ctrl+M…" badge shown (and auto-faded by CSS) while a chord awaits its second key. */
export default function ChordIndicator() {
  const { chordSince } = useShortcuts();
  if (chordSince === null) return null;
  return (
    <span
      key={chordSince}
      role="status"
      className="animate-chord rounded bg-indigo-100 px-2 py-1 font-mono text-xs font-semibold text-indigo-800"
    >
      Ctrl+M…
    </span>
  );
}
