import { LANGUAGES } from "@/lib/runners/types";
import ToolchainRow from "./ToolchainRow";

/** Workbench status: detected version of every language toolchain. */
export default function ToolchainPanel() {
  return (
    <section aria-label="Toolchain status" className="space-y-3">
      <h2 className="border-b border-rule pb-2 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-graphite">Toolchains</h2>
      <ul>
        {LANGUAGES.map((language) => (
          <ToolchainRow key={language} language={language} />
        ))}
      </ul>
    </section>
  );
}
