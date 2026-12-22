import Button from "@/components/common/buttons/Button";
import { useProject } from "@/context/ProjectContext";
import { formatUpdated } from "@/lib/home/recents";

/** Inline banner for save problems: disk conflicts (reload or overwrite) and other save errors. */
export default function SaveAlert() {
  const { conflict, error, reloadFromDisk, overwriteDisk } = useProject();
  if (!conflict && !error) return null;
  return (
    <div role="alert" className="flex flex-col gap-2 border-b border-rule border-l-[3px] border-l-err bg-sheet p-3 text-sm text-ink sm:flex-row sm:items-center sm:justify-between sm:px-4">
      <p className="min-w-0 break-words">
        {conflict
          ? `${error} Disk version ${conflict.revision}${conflict.updatedAt ? `, saved ${formatUpdated(conflict.updatedAt)}` : ""}. Your edits are not saved yet.`
          : `Save failed: ${error}`}
      </p>
      {conflict && (
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button onClick={() => void reloadFromDisk()}>Reload from disk</Button>
          <Button variant="danger" onClick={() => void overwriteDisk()}>Overwrite disk</Button>
        </div>
      )}
    </div>
  );
}
