import Button from "@/components/common/buttons/Button";
import { useShortcuts } from "@/context/ShortcutContext";
import ChordIndicator from "./ChordIndicator";
import EditorPrefsToggles from "./EditorPrefsToggles";
import FileMenu from "./FileMenu";
import HomeLink from "./HomeLink";
import LanguageSelect from "./LanguageSelect";
import RunControls from "./RunControls";
import SaveStatusBadge from "./SaveStatusBadge";
import SetupButton from "./SetupButton";
import TitleInput from "./TitleInput";

/** Top bar that wraps cleanly across desktop, tablet and mobile. */
export default function Toolbar() {
  const { openHelp } = useShortcuts();
  return (
    <header className="flex flex-col gap-3 border-b border-slate-200 bg-white p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 items-center gap-2 lg:flex-1">
        <HomeLink />
        <TitleInput />
        <SaveStatusBadge />
      </div>
      <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <LanguageSelect />
          <SetupButton />
        </div>
        <RunControls />
        <FileMenu />
        <div className="flex items-center gap-2">
          <EditorPrefsToggles />
          <Button onClick={openHelp}>Shortcuts</Button>
          <ChordIndicator />
        </div>
      </div>
    </header>
  );
}
