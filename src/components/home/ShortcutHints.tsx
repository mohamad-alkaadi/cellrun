const HINTS: { keys: string; label: string }[] = [
  { keys: "Ctrl+M H", label: "Show all shortcuts" },
  { keys: "Shift+Enter", label: "Run cell and move on" },
  { keys: "Ctrl+S", label: "Save notebook to disk" },
];

/** Short shortcut reminders next to the toolchain panel. */
export default function ShortcutHints() {
  return (
    <section aria-label="Shortcut reminders" className="space-y-3 rounded-lg bg-slate-900 p-4 ring-1 ring-slate-800">
      <h2 className="text-base font-semibold text-white">Shortcuts</h2>
      <ul className="space-y-2 text-sm">
        {HINTS.map((hint) => (
          <li key={hint.keys} className="flex items-center justify-between gap-3">
            <span className="text-slate-300">{hint.label}</span>
            <kbd className="shrink-0 rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-100 ring-1 ring-slate-700">{hint.keys}</kbd>
          </li>
        ))}
      </ul>
    </section>
  );
}
