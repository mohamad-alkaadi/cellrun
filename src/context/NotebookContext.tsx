"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { createCell, insertCell, moveCell, removeCell, updateCellSource } from "@/lib/notebook/cells";
import { downloadNotebook, parseNotebookText, readNotebookFile } from "@/lib/notebook/io";
import type { Cell, CellType } from "@/lib/notebook/types";
import type { Language } from "@/lib/runners/types";

interface NotebookContextValue {
  language: Language;
  cells: Cell[];
  fileError: string | null;
  setLanguage: (language: Language) => void;
  addCell: (type: CellType, afterId?: string) => void;
  editCell: (id: string, source: string) => void;
  deleteCell: (id: string) => void;
  shiftCell: (id: string, direction: -1 | 1) => void;
  saveNotebook: () => void;
  loadNotebook: (file: File) => Promise<boolean>;
}

const NotebookContext = createContext<NotebookContextValue | null>(null);

/** Provides notebook cells, active language and save/load actions. */
export function NotebookProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>("c");
  const [cells, setCells] = useState<Cell[]>(() => [createCell("code")]);
  const [fileError, setFileError] = useState<string | null>(null);

  const addCell = (type: CellType, afterId?: string) =>
    setCells((prev) => {
      const index = afterId ? prev.findIndex((c) => c.id === afterId) : prev.length - 1;
      return insertCell(prev, createCell(type), index);
    });
  const editCell = (id: string, source: string) => setCells((prev) => updateCellSource(prev, id, source));
  const deleteCell = (id: string) => setCells((prev) => removeCell(prev, id));
  const shiftCell = (id: string, dir: -1 | 1) => setCells((prev) => moveCell(prev, id, dir));
  const saveNotebook = () => downloadNotebook({ version: 1, language, cells });

  const loadNotebook = async (file: File): Promise<boolean> => {
    try {
      const parsed = parseNotebookText(await readNotebookFile(file));
      if (!parsed.ok) throw new Error(parsed.error);
      setLanguage(parsed.value.language);
      setCells(parsed.value.cells);
      setFileError(null);
      return true;
    } catch (error) {
      setFileError(error instanceof Error ? error.message : "Could not load notebook.");
      return false;
    }
  };

  const value = { language, cells, fileError, setLanguage, addCell, editCell, deleteCell, shiftCell, saveNotebook, loadNotebook };
  return <NotebookContext.Provider value={value}>{children}</NotebookContext.Provider>;
}

/** Reads the notebook context; must be used under NotebookProvider. */
export function useNotebook(): NotebookContextValue {
  const ctx = useContext(NotebookContext);
  if (!ctx) throw new Error("useNotebook must be used within NotebookProvider");
  return ctx;
}
