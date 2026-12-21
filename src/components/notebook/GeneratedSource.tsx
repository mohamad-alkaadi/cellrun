import { useExecution } from "@/context/ExecutionContext";

/** Displays the exact merged source when "View generated source" is on. */
export default function GeneratedSource({ source }: { source: string }) {
  const { showSource } = useExecution();
  if (!showSource) return null;
  return (
    <pre aria-label="generated source" className="max-h-96 overflow-auto rounded bg-slate-800 p-2 font-mono text-xs text-slate-200">{source}</pre>
  );
}
