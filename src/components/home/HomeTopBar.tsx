import ThemeToggle from "@/components/common/buttons/ThemeToggle";
import { useHome } from "@/context/HomeContext";
import { useToolchains } from "@/context/ToolchainContext";
import PillButton from "./PillButton";
import QuitServerButton from "./QuitServerButton";
import SearchBar from "./SearchBar";

/** Utility bar: search, Toolchains, Shortcuts, theme toggle, plus Quit server when launched by the CLI. */
export default function HomeTopBar({ cli = false }: { cli?: boolean }) {
  const { openShortcuts } = useHome();
  const { missing, openGuide } = useToolchains();
  const label = missing.length ? `Toolchains (${missing.length} missing)` : "Toolchains";
  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-rule bg-sheet px-4 py-2.5 sm:px-8">
      <div className="order-last w-full md:order-none md:w-auto md:max-w-md md:flex-1">
        <SearchBar />
      </div>
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <PillButton onClick={() => openGuide(missing[0])} className={missing.length ? "text-warn" : ""}>{label}</PillButton>
        <PillButton onClick={openShortcuts}>Shortcuts</PillButton>
        <ThemeToggle />
        {cli && <QuitServerButton />}
      </div>
    </header>
  );
}
