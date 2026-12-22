import { useShortcuts } from "@/context/ShortcutContext";

/** Small "Ctrl+M…" badge shown (and auto-faded by CSS) while a chord awaits its second key. */
export default function ChordIndicator() {
  const { chordSince } = useShortcuts();
  if (chordSince === null) return null;
  return (
    <span
      key={chordSince}
      role="status"
      className="animate-chord keycap border-accent text-accent"
    >
      Ctrl+M…
    </span>
  );
}
