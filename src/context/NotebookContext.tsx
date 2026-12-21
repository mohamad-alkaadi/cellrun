"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { changeCellType, createCell, createInitialCell, insertCell, insertionIndex, insertCellAbove, moveCell, removeCell, updateCellSource } from "@/lib/notebook/cells";
import { downloadNotebook, parseNotebookText, readNotebookFile } from "@/lib/notebook/io";
import type { Cell, CellType } from "@/lib/notebook/types";
import type { Language } from "@/lib/runners/types";
import { popDeleted, pushDeleted, restoreDeleted, type DeletedCell } from "@/lib/shortcuts/undo";

interface NotebookContextValue {
  language: Language;
  cells: Cell[];
  fileError: string | null;
  setLanguage: (language: Language) => void;
  addCell: (type: CellType, afterId?: string) => string;
  addCellAbove: (type: CellType, beforeId: string) => string;
  convertCell: (id: string, type: CellType) => void;
  restoreCell: () => string | null;
  editCell: (id: string, source: string) => void;
  deleteCell: (id: string) => void;
  shiftCell: (id: string, direction: -1 | 1) => void;
  saveNotebook: () => void;
  loadNotebook: (file: File) => Promise<boolean>;
}

const NotebookContext = createContext<NotebookContextValue | null>(null);

/** Provides notebook cells, active language and save/load actions. */
export function NotebookProvider({ children, initialLanguage = "c" }: { children: ReactNode; initialLanguage?: Language }) {
  const [language, setLanguage] = useState<Language>(initialLanguage);
  const [cells, setCells] = useState<Cell[]>(() => [createInitialCell()]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [deleted, setDeleted] = useState<DeletedCell[]>([]);

  const addCell = (type: CellType, afterId?: string): string => {
    const cell = createCell(type);
    setCells((prev) => insertCell(prev, cell, insertionIndex(prev, afterId)));
    return cell.id;
  };
  const addCellAbove = (type: CellType, beforeId: string): string => {
    const cell = createCell(type);
    setCells((prev) => insertCellAbove(prev, cell, beforeId));
    return cell.id;
  };
  const convertCell = (id: string, type: CellType) => setCells((prev) => changeCellType(prev, id, type));
  const editCell = (id: string, source: string) => setCells((prev) => updateCellSource(prev, id, source));
  const deleteCell = (id: string) => {
    const index = cells.findIndex((c) => c.id === id);
    if (index === -1) return;
    setDeleted((prev) => pushDeleted(prev, { cell: cells[index], index }));
    setCells((prev) => removeCell(prev, id));
  };
  const restoreCell = (): string | null => {
    const { stack, entry } = popDeleted(deleted);
    if (!entry) return null;
    setDeleted(stack);
    setCells((prev) => restoreDeleted(prev, entry));
    return entry.cell.id;
  };
  const shiftCell = (id: string, dir: -1 | 1) => setCells((prev) => moveCell(prev, id, dir));
  const saveNotebook = () => downloadNotebook({ version: 1, language, cells });

  const loadNotebook = async (file: File): Promise<boolean> => {
    try {
      const parsed = parseNotebookText(await readNotebookFile(file));
      if (!parsed.ok) throw new Error(parsed.error);
      setLanguage(parsed.value.language);
      setCells(parsed.value.cells);
      setDeleted([]);
      setFileError(null);
      return true;
    } catch (error) {
      setFileError(error instanceof Error ? error.message : "Could not load notebook.");
      return false;
    }
  };

  const value = {
    language, cells, fileError, setLanguage, addCell, addCellAbove, convertCell, editCell,
    deleteCell, restoreCell, shiftCell, saveNotebook, loadNotebook,
  };
  return <NotebookContext.Provider value={value}>{children}</NotebookContext.Provider>;
}

/** Reads the notebook context; must be used under NotebookProvider. */
export function useNotebook(): NotebookContextValue {
  const ctx = useContext(NotebookContext);
  if (!ctx) throw new Error("useNotebook must be used within NotebookProvider");
  return ctx;
}
