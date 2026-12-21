import { useExecution } from "@/context/ExecutionContext";
import { useNotebook } from "@/context/NotebookContext";
import { isLanguage } from "@/lib/runners/types";

const OPTIONS = [
  { value: "c", label: "C" },
  { value: "cpp", label: "C++" },
  { value: "go", label: "Go" },
  { value: "rust", label: "Rust" },
  { value: "csharp", label: "C#" },
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
];

/** Dropdown for the notebook's active language. */
export default function LanguageSelect() {
  const { language, setLanguage } = useNotebook();
  const { clearOutputs } = useExecution();

  const handleChange = (value: string) => {
    if (!isLanguage(value)) return;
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
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}
