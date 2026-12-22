import Button from "@/components/common/buttons/Button";
import { useEditorPrefs } from "@/context/EditorPrefsContext";

/** Subtle toolbar toggles for Vim, line numbers, auto-close braces and suggestions in code cells. */
export default function EditorPrefsToggles() {
  const { prefs, toggleVim, toggleLineNumbers, toggleAutoClose, toggleSuggestions } = useEditorPrefs();
  return (
    <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Editor preferences">
      <Button aria-pressed={prefs.vim} onClick={toggleVim} className="px-2 py-1 text-xs">
        Vim
      </Button>
      <Button aria-pressed={prefs.lineNumbers} onClick={toggleLineNumbers} className="px-2 py-1 text-xs">
        Line #
      </Button>
      <Button aria-pressed={prefs.autoCloseBrackets} onClick={toggleAutoClose} title="Auto-close brackets and quotes" className="px-2 py-1 text-xs">
        Braces
      </Button>
      <Button aria-pressed={prefs.suggestions} onClick={toggleSuggestions} title="Autocomplete suggestions while typing (Ctrl+Space always works)" className="px-2 py-1 text-xs">
        Suggest
      </Button>
    </div>
  );
}
