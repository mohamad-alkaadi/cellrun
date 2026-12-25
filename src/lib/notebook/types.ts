import type { Language, RunResult } from "../runners/types";

/** Kinds of notebook cell. */
export type CellType = "code" | "markdown";

/** One notebook cell. */
export interface Cell {
  id: string;
  type: CellType;
  source: string;
}

/** Persisted notebook document. */
export interface Notebook {
  version: 1;
  language: Language;
  cells: Cell[];
}

/** The editable part of a notebook: what the cells and the language selector change. */
export type NotebookDoc = Pick<Notebook, "language" | "cells">;

/** Result of running one cell: either a runner result or an error message. */
export interface CellOutput {
  result?: RunResult;
  error?: string;
  /** Status line shown above the output, e.g. "Not run: execution stopped in cell 2". */
  note?: string;
}
