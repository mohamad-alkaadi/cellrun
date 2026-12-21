"use client";

import AddCellBar from "./AddCellBar";
import CellList from "./CellList";
import Toolbar from "./Toolbar";

/** Notebook view: toolbar, cells and add-cell controls. */
export default function NotebookPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Toolbar />
      <main className="mx-auto w-full max-w-4xl min-w-0 space-y-4 p-3 sm:p-4">
        <CellList />
        <AddCellBar />
      </main>
    </div>
  );
}
