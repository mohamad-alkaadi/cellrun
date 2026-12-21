"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { isSuccess, runCellById } from "@/lib/api/run-cell";
import type { CellOutput } from "@/lib/notebook/types";
import { useNotebook } from "./NotebookContext";

interface ExecutionContextValue {
  outputs: Record<string, CellOutput>;
  busyId: string | null;
  showSource: boolean;
  runCell: (id: string) => Promise<boolean>;
  runAll: () => Promise<void>;
  toggleSource: () => void;
  clearOutputs: () => void;
}

const ExecutionContext = createContext<ExecutionContextValue | null>(null);

/** Provides cell execution, stored outputs and the generated-source toggle. */
export function ExecutionProvider({ children }: { children: ReactNode }) {
  const { language, cells } = useNotebook();
  const [outputs, setOutputs] = useState<Record<string, CellOutput>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showSource, setShowSource] = useState(false);

  const runCell = async (id: string): Promise<boolean> => {
    if (busyId) return false;
    setBusyId(id);
    const output = await runCellById(language, cells, id);
    setOutputs((prev) => ({ ...prev, [id]: output }));
    setBusyId(null);
    return isSuccess(output);
  };

  const runAll = async () => {
    for (const cell of cells) {
      if (cell.type !== "code") continue;
      if (!(await runCell(cell.id))) break;
    }
  };

  const toggleSource = () => setShowSource((prev) => !prev);
  const clearOutputs = () => setOutputs({});

  const value = { outputs, busyId, showSource, runCell, runAll, toggleSource, clearOutputs };
  return <ExecutionContext.Provider value={value}>{children}</ExecutionContext.Provider>;
}

/** Reads the execution context; must be used under ExecutionProvider. */
export function useExecution(): ExecutionContextValue {
  const ctx = useContext(ExecutionContext);
  if (!ctx) throw new Error("useExecution must be used within ExecutionProvider");
  return ctx;
}
