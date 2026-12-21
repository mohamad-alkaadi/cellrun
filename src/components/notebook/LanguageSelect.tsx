import { useExecution } from "@/context/ExecutionContext";
import { useNotebook } from "@/context/NotebookContext";
import { useToolchains } from "@/context/ToolchainContext";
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
    <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
      Language
      <select
        value={language}
        onChange={(e) => handleChange(e.target.value)}
        className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm"
      >
        {OPTIONS.map((o) => {
          const installed = isAvailable(o.value as Language);
          return (
            <option key={o.value} value={o.value} disabled={!installed} className={installed ? "" : "text-slate-400"}>
              {installed ? o.label : `${o.label} (not installed)`}
            </option>
          );
        })}
      </select>
    </label>
  );
}
