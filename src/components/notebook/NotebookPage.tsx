"use client";

import { useShortcuts } from "@/context/ShortcutContext";
import AddCellBar from "./AddCellBar";
import CellList from "./CellList";
import InstallGuideModal from "./InstallGuideModal";
import MissingLanguageBanner from "./MissingLanguageBanner";
import SaveAlert from "./SaveAlert";
import ShortcutsModal from "./ShortcutsModal";
import Toolbar from "./Toolbar";

/** Notebook view: toolbar, cells and add-cell controls; owns the notebook-level key handler. */
export default function NotebookPage() {
  const { onRootKeyDown } = useShortcuts();
  return (
    <div tabIndex={-1} onKeyDown={onRootKeyDown} className="min-h-screen bg-slate-50 outline-none">
      <Toolbar />
      <SaveAlert />
      <MissingLanguageBanner />
      <main className="mx-auto w-full max-w-4xl min-w-0 space-y-4 p-3 sm:p-4">
        <CellList />
        <AddCellBar />
      </main>
      <ShortcutsModal />
      <InstallGuideModal />
    </div>
  );
}
