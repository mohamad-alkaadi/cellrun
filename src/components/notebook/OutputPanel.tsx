import { useExecution } from "@/context/ExecutionContext";
import GeneratedSource from "./GeneratedSource";

/** Shows stdout, stderr, exit code and timing for one cell as plain text. */
export default function OutputPanel({ cellId }: { cellId: string }) {
  const { outputs, busyId, hiddenOutputs } = useExecution();
  const output = outputs[cellId];
  if (busyId === cellId) return <p className="text-sm text-slate-500">Running…</p>;
  if (!output) return null;
  if (hiddenOutputs[cellId]) return <p className="text-xs text-slate-400">Output hidden (Ctrl+M O to show)</p>;
  if (output.error) return <p role="alert" className="text-sm text-red-700">{output.error}</p>;
  const result = output.result!;
  return (
    <div className="space-y-2" data-testid="output">
      <p className="text-xs text-slate-600">
        exit code {result.exitCode} · {result.executionTimeMs} ms
      </p>
      {result.stdout && (
        <pre aria-label="stdout" className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded bg-slate-100 p-2 font-mono text-sm text-slate-900">{result.stdout}</pre>
      )}
      {result.stderr && (
        <pre aria-label="stderr" className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded bg-red-50 p-2 font-mono text-sm text-red-800">{result.stderr}</pre>
      )}
      <GeneratedSource source={result.generatedSource} />
    </div>
  );
}
