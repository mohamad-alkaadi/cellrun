import Button from "@/components/common/buttons/Button";
import { useEditorPrefs } from "@/context/EditorPrefsContext";

/** Subtle toolbar toggles for Vim keybindings and line numbers in code cells. */
export default function EditorPrefsToggles() {
  const { prefs, toggleVim, toggleLineNumbers } = useEditorPrefs();
  return (
    <div className="flex items-center gap-1" role="group" aria-label="Editor preferences">
      <Button aria-pressed={prefs.vim} onClick={toggleVim} className="px-2 py-1 text-xs aria-pressed:bg-indigo-100 aria-pressed:text-indigo-800">
        Vim
      </Button>
      <Button aria-pressed={prefs.lineNumbers} onClick={toggleLineNumbers} className="px-2 py-1 text-xs aria-pressed:bg-indigo-100 aria-pressed:text-indigo-800">
        Line #
      </Button>
    </div>
  );
}
