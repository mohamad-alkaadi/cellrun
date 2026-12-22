import { useState } from "react";
import Link from "next/link";

interface RowMenuProps {
  id: string;
  title: string;
  onRename: () => void;
  onExport: () => void;
  onDelete: () => void;
}

const ITEM = "block w-full px-3 py-2 text-left text-sm text-ink hover:bg-well focus:bg-well focus:outline-none";

/** The "⋯" menu of a recents row: Open, Rename, Export .json, Delete. */
export default function RowMenu({ id, title, onRename, onExport, onDelete }: RowMenuProps) {
  const [open, setOpen] = useState(false);
  const pick = (action: () => void) => () => {
    setOpen(false);
    action();
  };
  return (
    <div className="relative shrink-0" onKeyDown={(event) => event.key === "Escape" && setOpen(false)}>
      <button
        type="button"
        aria-label={`Actions for ${title}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="rounded-[2px] px-2 py-1 text-graphite hover:bg-well hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
      >
        ⋯
      </button>
      {open && (
        <>
          <button type="button" aria-label="Close menu" tabIndex={-1} onClick={() => setOpen(false)} className="fixed inset-0 z-10 cursor-default" />
          <div role="menu" className="absolute right-0 z-20 mt-1 w-40 overflow-hidden rounded-[2px] border border-ink bg-sheet shadow-[4px_4px_0_var(--c-rule)]">
            <Link role="menuitem" href={`/notebook/${id}`} className={ITEM}>Open</Link>
            <button type="button" role="menuitem" onClick={pick(onRename)} className={ITEM}>Rename</button>
            <button type="button" role="menuitem" onClick={pick(onExport)} className={ITEM}>Export .json</button>
            <button type="button" role="menuitem" onClick={pick(onDelete)} className={`${ITEM} text-err`}>Delete</button>
          </div>
        </>
      )}
    </div>
  );
}
