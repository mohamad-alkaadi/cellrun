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
          className={`rounded-md px-3 py-1.5 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${value === o.id ? "bg-indigo-600 text-white" : "bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-100"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
