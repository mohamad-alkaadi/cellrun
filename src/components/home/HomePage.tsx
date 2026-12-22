"use client";

import ShortcutsDialog from "@/components/common/modals/ShortcutsDialog";
import InstallGuideModal from "@/components/notebook/InstallGuideModal";
import { useHome } from "@/context/HomeContext";
import ActionPills from "./ActionPills";
import HomeTopBar from "./HomeTopBar";
import LanguageCards from "./LanguageCards";
import RecentsSection from "./RecentsSection";
import ShortcutHints from "./ShortcutHints";
import ToolchainPanel from "./ToolchainPanel";

/** Colab-style home launcher: search, new / import, language cards, recents and toolchain status. */
export default function HomePage({ cli = false }: { cli?: boolean }) {
  const { error, shortcutsOpen, closeShortcuts } = useHome();
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <HomeTopBar cli={cli} />
      <main className="mx-auto w-full max-w-6xl min-w-0 space-y-6 p-4 sm:p-6">
        <ActionPills />
        {error && <p role="alert" className="rounded-md bg-red-950 px-3 py-2 text-sm text-red-200 ring-1 ring-red-800">{error}</p>}
        <LanguageCards />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <RecentsSection />
          <aside className="min-w-0 space-y-4">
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
