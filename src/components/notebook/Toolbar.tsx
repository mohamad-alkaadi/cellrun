import Button from "@/components/common/buttons/Button";
import { useShortcuts } from "@/context/ShortcutContext";
import ChordIndicator from "./ChordIndicator";
import FileMenu from "./FileMenu";
import LanguageSelect from "./LanguageSelect";
import RunControls from "./RunControls";

/** Top bar that wraps cleanly across desktop, tablet and mobile. */
export default function Toolbar() {
  const { openHelp } = useShortcuts();
  return (
    <header className="flex flex-col gap-3 border-b border-slate-200 bg-white p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
      <h1 className="text-lg font-bold text-slate-900">CellRun</h1>
      <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:gap-4">
        <LanguageSelect />
        <RunControls />
        <FileMenu />
        <div className="flex items-center gap-2">
          <Button onClick={openHelp}>Shortcuts</Button>
          <ChordIndicator />
        </div>
      </div>
    </header>
  );
}
