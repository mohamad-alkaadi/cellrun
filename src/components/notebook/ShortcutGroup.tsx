import type { ShortcutGroupInfo } from "@/lib/shortcuts/catalog";

/** One titled list of shortcuts inside the cheatsheet. */
export default function ShortcutGroup({ group }: { group: ShortcutGroupInfo }) {
  return (
    <section className="min-w-0">
      <h3 className="mb-2 text-sm font-semibold text-slate-900">{group.title}</h3>
      <ul className="space-y-1.5">
        {group.items.map((item) => (
          <li key={item.keys} className="flex flex-col gap-0.5 text-sm sm:flex-row sm:items-baseline sm:gap-3">
            <kbd className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800 ring-1 ring-slate-300 sm:w-40">{item.keys}</kbd>
            <span className="min-w-0 break-words text-slate-700">{item.label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
