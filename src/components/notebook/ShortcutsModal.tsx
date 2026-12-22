import ShortcutsDialog from "@/components/common/modals/ShortcutsDialog";
import { useShortcuts } from "@/context/ShortcutContext";

/** Keyboard shortcuts cheatsheet for the notebook; opened with Ctrl+M H or the toolbar button. */
export default function ShortcutsModal() {
  const { helpOpen, closeHelp } = useShortcuts();
  return helpOpen ? <ShortcutsDialog onClose={closeHelp} /> : null;
}
