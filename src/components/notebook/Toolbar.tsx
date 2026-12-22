import Button from "@/components/common/buttons/Button";
import ThemeToggle from "@/components/common/buttons/ThemeToggle";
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

/** Title block of the notebook sheet: identity row on top, controls row beneath; wraps cleanly on every viewport. */
export default function Toolbar() {
  const { openHelp } = useShortcuts();
  return (
    <header className="space-y-3 border-b border-rule bg-sheet p-3 sm:p-4">
      <div className="flex min-w-0 items-center gap-3">
        <HomeLink />
        <TitleInput />
        <SaveStatusBadge />
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <ChordIndicator />
          <ThemeToggle />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-rule pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <LanguageSelect />
          <SetupButton />
        </div>
        <RunControls />
        <FileMenu />
        <div className="flex flex-wrap items-center gap-2">
          <EditorPrefsToggles />
          <Button onClick={openHelp}>Shortcuts</Button>
        </div>
      </div>
    </header>
  );
}
