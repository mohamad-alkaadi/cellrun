"use client";

import ShortcutsDialog from "@/components/common/modals/ShortcutsDialog";
import InstallGuideModal from "@/components/notebook/InstallGuideModal";
import { useHome } from "@/context/HomeContext";
import ActionPills from "./ActionPills";
import HomeMasthead from "./HomeMasthead";
import HomeTopBar from "./HomeTopBar";
import LanguageCards from "./LanguageCards";
import RecentsSection from "./RecentsSection";
import ShortcutHints from "./ShortcutHints";
import ToolchainPanel from "./ToolchainPanel";

/** Workbench index: masthead, action row, language index tabs, and a ledger of recents beside the bench status. */
export default function HomePage({ cli = false }: { cli?: boolean }) {
  const { error, shortcutsOpen, closeShortcuts } = useHome();
  return (
    <div className="bg-drafting-grid min-h-screen bg-canvas text-ink">
      <HomeTopBar cli={cli} />
      <main className="mx-auto w-full max-w-6xl min-w-0 space-y-8 p-4 sm:p-8">
        <HomeMasthead />
        <ActionPills />
        {error && <p role="alert" className="border border-err/50 border-l-[3px] border-l-err bg-sheet px-3 py-2 text-sm text-err">{error}</p>}
        <LanguageCards />
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)] lg:gap-12">
          <RecentsSection />
          <aside className="min-w-0 space-y-8 lg:border-l lg:border-rule lg:pl-8">
            <ToolchainPanel />
            <ShortcutHints />
          </aside>
        </div>
      </main>
      {shortcutsOpen && <ShortcutsDialog onClose={closeShortcuts} />}
      <InstallGuideModal />
    </div>
  );
}
