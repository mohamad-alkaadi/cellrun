import KeyCaps from "@/components/common/keys/KeyCaps";

const HINTS: { keys: string; label: string }[] = [
  { keys: "Ctrl+M H", label: "Show all shortcuts" },
  { keys: "Shift+Enter", label: "Run cell and move on" },
  { keys: "Ctrl+S", label: "Save notebook to disk" },
];

/** Short shortcut reminders with tactile keycaps, below the toolchain list. */
export default function ShortcutHints() {
  return (
    <section aria-label="Shortcut reminders" className="space-y-3">
      <h2 className="border-b border-rule pb-2 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-graphite">Shortcuts</h2>
      <ul className="space-y-2.5 text-sm">
        {HINTS.map((hint) => (
          <li key={hint.keys} className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-graphite">{hint.label}</span>
            <KeyCaps keys={hint.keys} />
          </li>
        ))}
      </ul>
    </section>
  );
}
