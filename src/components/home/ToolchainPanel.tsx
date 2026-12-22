import { LANGUAGES } from "@/lib/runners/types";
import ToolchainRow from "./ToolchainRow";

/** Right-column status of every language toolchain. */
export default function ToolchainPanel() {
  return (
    <section aria-label="Toolchain status" className="space-y-3 rounded-lg bg-slate-900 p-4 ring-1 ring-slate-800">
      <h2 className="text-base font-semibold text-white">Toolchains</h2>
      <ul className="space-y-2">
        {LANGUAGES.map((language) => (
          <ToolchainRow key={language} language={language} />
        ))}
      </ul>
    </section>
  );
}
