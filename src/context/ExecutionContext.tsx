"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { isSuccess, runCellById } from "@/lib/api/run-cell";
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

  const runCell = async (id: string): Promise<boolean> => {
    if (busyId) return false;
    if (!isAvailable(language)) {
      setOutputs((prev) => ({ ...prev, [id]: { error: missingMessage(language) } }));
      return false;
    }
    setBusyId(id);
    const output = await runCellById(language, cells, id);
    setOutputs((prev) => ({ ...prev, [id]: output }));
    setBusyId(null);
    return isSuccess(output);
  };

  const runIds = async (ids: string[]) => {
    for (const id of ids) if (!(await runCell(id))) break;
  };
  const runAll = () => runIds(codeIdsInScope(cells, null, "all"));
  const runBefore = (id: string) => runIds(codeIdsInScope(cells, id, "before"));
  const runAfter = (id: string) => runIds(codeIdsInScope(cells, id, "after"));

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
