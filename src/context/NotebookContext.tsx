"use client";

import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { changeCellType, createCell, createInitialCell, insertCell, insertionIndex, insertCellAbove, moveCell, removeCell, updateCellSource } from "@/lib/notebook/cells";
import { downloadNotebook, parseNotebookText, readNotebookFile } from "@/lib/notebook/io";
import type { Cell, CellType, NotebookDoc } from "@/lib/notebook/types";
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
  exportNotebook: (fileName?: string) => void;
  loadNotebook: (file: File) => Promise<boolean>;
}

const NotebookContext = createContext<NotebookContextValue | null>(null);

interface NotebookProviderProps {
  children: ReactNode;
  initialLanguage?: Language;
  initialCells?: Cell[];
  /** Called with the new document after every user edit (never for the initial value). */
  onChange?: (doc: NotebookDoc) => void;
}

/** Provides notebook cells, active language and export/import actions; reports every edit through `onChange`. */
export function NotebookProvider({ children, initialLanguage = "c", initialCells, onChange }: NotebookProviderProps) {
  const [doc, setDoc] = useState<NotebookDoc>(() => ({ language: initialLanguage, cells: initialCells ?? [createInitialCell()] }));
  const [fileError, setFileError] = useState<string | null>(null);
  const [deleted, setDeleted] = useState<DeletedCell[]>([]);
  const docRef = useRef(doc);

  const commit = (next: NotebookDoc) => {
    docRef.current = next;
    setDoc(next);
    onChange?.(next);
  };
  const edit = (change: (cells: Cell[]) => Cell[]) => {
    const { cells } = docRef.current;
    const next = change(cells);
    if (next !== cells) commit({ ...docRef.current, cells: next });
  };
  const setLanguage = (language: Language) => {
    if (language !== docRef.current.language) commit({ ...docRef.current, language });
  };
  const addCell = (type: CellType, afterId?: string): string => {
    const cell = createCell(type);
    edit((prev) => insertCell(prev, cell, insertionIndex(prev, afterId)));
    return cell.id;
  };
  const addCellAbove = (type: CellType, beforeId: string): string => {
    const cell = createCell(type);
    edit((prev) => insertCellAbove(prev, cell, beforeId));
    return cell.id;
  };
  const convertCell = (id: string, type: CellType) => edit((prev) => changeCellType(prev, id, type));
  const editCell = (id: string, source: string) => edit((prev) => updateCellSource(prev, id, source));
  const deleteCell = (id: string) => {
    const index = docRef.current.cells.findIndex((c) => c.id === id);
    if (index === -1) return;
    const entry = { cell: docRef.current.cells[index], index };
    setDeleted((prev) => pushDeleted(prev, entry));
    edit((prev) => removeCell(prev, id));
  };
  const restoreCell = (): string | null => {
    const { stack, entry } = popDeleted(deleted);
    if (!entry) return null;
    setDeleted(stack);
    edit((prev) => restoreDeleted(prev, entry));
    return entry.cell.id;
  };
  const shiftCell = (id: string, dir: -1 | 1) => edit((prev) => moveCell(prev, id, dir));
  const exportNotebook = (fileName?: string) => downloadNotebook({ version: 1, ...doc }, fileName);

  const loadNotebook = async (file: File): Promise<boolean> => {
    try {
      const parsed = parseNotebookText(await readNotebookFile(file));
      if (!parsed.ok) throw new Error(parsed.error);
      commit({ language: parsed.value.language, cells: parsed.value.cells });
      setDeleted([]);
      setFileError(null);
      return true;
    } catch (error) {
      setFileError(error instanceof Error ? error.message : "Could not load notebook.");
      return false;
    }
  };

  const value = {
    language: doc.language, cells: doc.cells, fileError, setLanguage, addCell, addCellAbove, convertCell, editCell,
    deleteCell, restoreCell, shiftCell, exportNotebook, loadNotebook,
  };
  return <NotebookContext.Provider value={value}>{children}</NotebookContext.Provider>;
}

/** Reads the notebook context; must be used under NotebookProvider. */
export function useNotebook(): NotebookContextValue {
  const ctx = useContext(NotebookContext);
  if (!ctx) throw new Error("useNotebook must be used within NotebookProvider");
  return ctx;
}
