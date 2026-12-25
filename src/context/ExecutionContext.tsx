"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { isSuccess, runCellsByIds } from "@/lib/api/run-cell";
import type { CellOutput } from "@/lib/notebook/types";
import { codeIdsInScope } from "@/lib/shortcuts/run-range";
import { missingMessage } from "@/lib/toolchains/status";
import { useNotebook } from "./NotebookContext";
import { useToolchains } from "./ToolchainContext";

interface ExecutionContextValue {
  outputs: Record<string, CellOutput>;
  busyId: string | null;
  canRun: boolean;
  showSource: boolean;
  runCell: (id: string) => Promise<boolean>;
  hiddenOutputs: Record<string, boolean>;
  runAll: () => Promise<void>;
  runBefore: (id: string) => Promise<void>;
  runAfter: (id: string) => Promise<void>;
  runAndInsertBelow: (id: string) => string;
  toggleOutput: (id: string) => void;
  toggleSource: () => void;
  clearOutputs: () => void;
}

const ExecutionContext = createContext<ExecutionContextValue | null>(null);

/** Provides cell execution, stored outputs and the generated-source toggle. */
export function ExecutionProvider({ children }: { children: ReactNode }) {
  const { language, cells, addCell } = useNotebook();
  const { isAvailable } = useToolchains();
  const [outputs, setOutputs] = useState<Record<string, CellOutput>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showSource, setShowSource] = useState(false);
  const [hiddenOutputs, setHiddenOutputs] = useState<Record<string, boolean>>({});

  const runTargets = async (ids: string[]): Promise<boolean> => {
    const last = ids[ids.length - 1];
    if (busyId || !last) return false;
    if (!isAvailable(language)) {
      setOutputs((prev) => ({ ...prev, [last]: { error: missingMessage(language) } }));
      return false;
    }
    setBusyId(last);
    const routed = await runCellsByIds(language, cells, ids);
    setOutputs((prev) => ({ ...prev, ...routed }));
    setBusyId(null);
    return isSuccess(routed[last]);
  };
  const runCell = (id: string) => runTargets([id]);
  const runAll = async () => void (await runTargets(codeIdsInScope(cells, null, "all")));
  const runBefore = async (id: string) => void (await runTargets(codeIdsInScope(cells, id, "before")));
  const runAfter = async (id: string) => void (await runTargets(codeIdsInScope(cells, id, "after")));

  const runAndInsertBelow = (id: string): string => {
    const newId = addCell("code", id);
    if (cells.find((c) => c.id === id)?.type === "code") void runCell(id);
    return newId;
  };
  const toggleOutput = (id: string) => setHiddenOutputs((prev) => ({ ...prev, [id]: !prev[id] }));

  const toggleSource = () => setShowSource((prev) => !prev);
  const clearOutputs = () => setOutputs({});

  const value = {
    outputs, busyId, canRun: isAvailable(language), showSource, hiddenOutputs, runCell, runAll, runBefore, runAfter,
    runAndInsertBelow, toggleOutput, toggleSource, clearOutputs,
  };
  return <ExecutionContext.Provider value={value}>{children}</ExecutionContext.Provider>;
}

/** Reads the execution context; must be used under ExecutionProvider. */
export function useExecution(): ExecutionContextValue {
  const ctx = useContext(ExecutionContext);
  if (!ctx) throw new Error("useExecution must be used within ExecutionProvider");
  return ctx;
}
