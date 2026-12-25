import { useExecution } from "@/context/ExecutionContext";
import { cellStatus } from "@/lib/notebook/cell-status";
import GeneratedSource from "./GeneratedSource";

const EXIT_TONE = { pass: "text-ok", fail: "text-err", running: "text-warn", idle: "text-graphite" };

/** Shows stdout, stderr, exit code and timing for one cell inside a recessed output well. */
export default function OutputPanel({ cellId }: { cellId: string }) {
  const { outputs, busyId, hiddenOutputs } = useExecution();
  const output = outputs[cellId];
  if (busyId === cellId) return <p role="status" className="font-mono text-xs uppercase tracking-wider text-warn">Running…</p>;
  if (!output) return null;
  if (hiddenOutputs[cellId]) return <p className="font-mono text-xs text-graphite">Output hidden (Ctrl+M O to show)</p>;
  if (output.error) return <p role="alert" className="border border-rule border-l-[3px] border-l-err bg-well p-2 text-sm text-err">{output.error}</p>;
  const result = output.result!;
  return (
    <div className="space-y-2 border border-rule bg-well p-3" data-testid="output">
      <p className={`font-mono text-xs font-bold tabular ${EXIT_TONE[cellStatus(output, false)]}`}>
        exit code {result.exitCode} · {result.executionTimeMs} ms
      </p>
      {output.note && <p role="note" className="font-mono text-xs text-warn">{output.note}</p>}
      {!result.stdout && !result.stderr && !output.note && result.exitCode === 0 && (
        <p className="font-mono text-xs text-graphite">No output (compiled OK)</p>
      )}
      {result.stdout && (
        <pre aria-label="stdout" className="max-h-80 overflow-auto whitespace-pre-wrap break-words font-mono text-[13px] leading-relaxed text-ink">{result.stdout}</pre>
      )}
      {result.stderr && (
        <pre aria-label="stderr" className="max-h-80 overflow-auto whitespace-pre-wrap break-words border-l-2 border-err pl-2 font-mono text-[13px] leading-relaxed text-err">{result.stderr}</pre>
      )}
      <GeneratedSource source={result.generatedSource} />
    </div>
  );
}
