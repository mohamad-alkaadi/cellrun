import type { KeyboardEvent } from "react";
import Button from "@/components/common/buttons/Button";
import { useShortcuts } from "@/context/ShortcutContext";
import { SHORTCUT_GROUPS } from "@/lib/shortcuts/catalog";
import ShortcutGroup from "./ShortcutGroup";

const focusOnMount = (el: HTMLElement | null) => el?.focus();

/** Keyboard shortcuts cheatsheet; Esc closes it before touching cell focus. */
export default function ShortcutsModal() {
  const { helpOpen, closeHelp } = useShortcuts();
  if (!helpOpen) return null;

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    closeHelp();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Keyboard shortcuts"
        tabIndex={-1}
        ref={focusOnMount}
        onKeyDown={handleKeyDown}
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-t-lg bg-white p-4 shadow-xl outline-none sm:rounded-lg sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">Keyboard shortcuts</h2>
          <Button onClick={closeHelp}>Close</Button>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {SHORTCUT_GROUPS.map((group) => (
            <ShortcutGroup key={group.title} group={group} />
          ))}
        </div>
      </div>
    </div>
  );
}
