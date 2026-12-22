import type { KeyboardEvent } from "react";
import Button from "@/components/common/buttons/Button";
import { SHORTCUT_GROUPS } from "@/lib/shortcuts/catalog";
import ShortcutGroup from "./ShortcutGroup";

const focusOnMount = (el: HTMLElement | null) => el?.focus();

interface ShortcutsDialogProps {
  onClose: () => void;
}

/** Keyboard shortcuts cheatsheet dialog shared by the notebook and the home page; Esc closes it first. */
export default function ShortcutsDialog({ onClose }: ShortcutsDialogProps) {
  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-scrim p-0 sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Keyboard shortcuts"
        tabIndex={-1}
        ref={focusOnMount}
        onKeyDown={handleKeyDown}
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-t-[4px] border border-rule bg-sheet p-4 text-ink outline-none sm:rounded-[2px] sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold tracking-tight">Keyboard shortcuts</h2>
          <Button onClick={onClose}>Close</Button>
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
