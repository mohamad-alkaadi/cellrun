import { OS_OPTIONS, type OsId } from "@/lib/toolchains/install-guides";

/** Operating-system tab strip; wraps on narrow screens. */
export default function OsTabs({ value, onChange }: { value: OsId; onChange: (os: OsId) => void }) {
  return (
    <div role="tablist" aria-label="Operating system" className="flex flex-wrap gap-2">
      {OS_OPTIONS.map((o) => (
        <button
          key={o.id}
          type="button"
          role="tab"
          aria-selected={value === o.id}
          onClick={() => onChange(o.id)}
          className={`border-t-[3px] px-3 py-1.5 font-mono text-xs uppercase tracking-wider focus-visible:outline-2 focus-visible:outline-accent ${value === o.id ? "border-t-accent bg-sheet text-ink" : "border-t-rule bg-well text-graphite hover:text-ink"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
