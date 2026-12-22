import { useToolchains } from "@/context/ToolchainContext";
import { LANGUAGES } from "@/lib/runners/types";

/** Bold left-aligned masthead with the live toolchain count and a hairline rule beneath. */
export default function HomeMasthead() {
  const { missing } = useToolchains();
  const live = LANGUAGES.length - missing.length;
  return (
    <section aria-label="CellRun" className="border-b-2 border-ink pb-4">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-graphite">Local notebook bench</p>
      <div className="mt-1 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <h1 className="font-display text-5xl font-bold leading-none tracking-[-0.04em] text-ink sm:text-7xl">CellRun</h1>
        <p role="status" aria-label="Live toolchains" className="font-mono text-xs uppercase tracking-wider text-graphite tabular">
          <span className="text-lg font-bold text-accent">{String(live).padStart(2, "0")}</span>
          <span> / {String(LANGUAGES.length).padStart(2, "0")} toolchains live</span>
        </p>
      </div>
    </section>
  );
}
