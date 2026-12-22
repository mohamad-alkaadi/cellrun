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
    <div tabIndex={-1} onKeyDown={onRootKeyDown} className="min-h-screen bg-canvas text-ink outline-none">
      <Toolbar />
      <SaveAlert />
      <MissingLanguageBanner />
      <main className="bg-margin-rule mx-auto w-full max-w-4xl min-w-0 space-y-5 p-3 pb-16 sm:p-6 sm:pb-16">
        <CellList />
        <AddCellBar />
      </main>
      <ShortcutsModal />
      <InstallGuideModal />
    </div>
  );
}
