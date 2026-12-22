import { useExecution } from "@/context/ExecutionContext";
import { useNotebook } from "@/context/NotebookContext";
import { useToolchains } from "@/context/ToolchainContext";
import LanguageStamp from "@/components/common/badges/LanguageStamp";
import { isLanguage, type Language } from "@/lib/runners/types";

const OPTIONS = [
  { value: "c", label: "C" },
  { value: "cpp", label: "C++" },
  { value: "go", label: "Go" },
  { value: "rust", label: "Rust" },
  { value: "csharp", label: "C#" },
  { value: "java", label: "Java" },
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
];

/** Dropdown for the notebook's active language; uninstalled languages stay visible but disabled. */
export default function LanguageSelect() {
  const { language, setLanguage } = useNotebook();
  const { clearOutputs } = useExecution();
  const { isAvailable } = useToolchains();

  const handleChange = (value: string) => {
    if (!isLanguage(value) || !isAvailable(value)) return;
    setLanguage(value);
    clearOutputs();
  };

  return (
    <div className="flex items-center gap-2">
      <span aria-hidden><LanguageStamp language={language} className="border-b-2 border-accent pb-0.5 text-sm text-ink" /></span>
      <label className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-graphite">
        Language
        <select
          value={language}
          onChange={(e) => handleChange(e.target.value)}
          className="rounded-[2px] border border-rule bg-sheet px-2 py-1.5 font-sans text-[13px] font-medium normal-case tracking-normal text-ink focus-visible:outline-2 focus-visible:outline-accent"
        >
          {OPTIONS.map((o) => {
            const installed = isAvailable(o.value as Language);
            return (
              <option key={o.value} value={o.value} disabled={!installed} className={installed ? "" : "text-graphite"}>
                {installed ? o.label : `${o.label} (not installed)`}
              </option>
            );
          })}
        </select>
      </label>
    </div>
  );
}
