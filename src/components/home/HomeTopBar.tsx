import { useHome } from "@/context/HomeContext";
import { useToolchains } from "@/context/ToolchainContext";
import PillButton from "./PillButton";
import QuitServerButton from "./QuitServerButton";
import SearchBar from "./SearchBar";

/** Top bar: logo, centered search, Toolchains and Shortcuts buttons, plus Quit server when launched by the CLI. */
export default function HomeTopBar({ cli = false }: { cli?: boolean }) {
  const { openShortcuts } = useHome();
  const { missing, openGuide } = useToolchains();
  const label = missing.length ? `Toolchains (${missing.length} missing)` : "Toolchains";
  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-slate-800 px-4 py-3 sm:px-6">
      <span className="text-lg font-bold tracking-tight text-white">CellRun</span>
      <div className="order-last w-full md:order-none md:mx-auto md:w-auto md:flex-1 md:max-w-xl">
        <SearchBar />
      </div>
      <div className="ml-auto flex flex-wrap gap-2">
        <PillButton onClick={() => openGuide(missing[0])} className={missing.length ? "text-amber-300" : ""}>{label}</PillButton>
        <PillButton onClick={openShortcuts}>Shortcuts</PillButton>
        {cli && <QuitServerButton />}
      </div>
    </header>
  );
}
