import type { ShortcutGroupInfo } from "@/lib/shortcuts/catalog";
import KeyCaps from "@/components/common/keys/KeyCaps";

/** One titled list of shortcuts inside the cheatsheet. */
export default function ShortcutGroup({ group }: { group: ShortcutGroupInfo }) {
  return (
    <section className="min-w-0">
      <h3 className="mb-2 border-b border-rule pb-1 font-mono text-[11px] font-bold uppercase tracking-widest text-graphite">{group.title}</h3>
      <ul className="space-y-2">
        {group.items.map((item) => (
          <li key={item.keys} className="flex flex-col gap-1 text-sm sm:flex-row sm:items-baseline sm:gap-3">
            <span className="shrink-0 sm:w-44"><KeyCaps keys={item.keys} /></span>
            <span className="min-w-0 break-words text-graphite">{item.label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
