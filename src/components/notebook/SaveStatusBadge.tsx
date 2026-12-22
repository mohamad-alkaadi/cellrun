import { useProject } from "@/context/ProjectContext";
import { SAVE_LABELS, type SaveStatus } from "@/lib/project/save-outcome";

const TONES: Record<SaveStatus, string> = {
  saved: "border-ok/50 text-ok",
  unsaved: "border-run/60 text-warn",
  saving: "border-rule text-graphite",
  failed: "border-err/60 text-err",
};

/** Small badge showing Saved / Unsaved / Saving… / Save failed. */
export default function SaveStatusBadge() {
  const { persisted, status } = useProject();
  if (!persisted) return null;
  return (
    <span role="status" aria-label="Save status" data-status={status} className={`inline-flex shrink-0 items-center gap-1.5 rounded-[2px] border bg-sheet px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider ${TONES[status]}`}>
      <span aria-hidden className="size-1.5 bg-current" />
      {SAVE_LABELS[status]}
    </span>
  );
}
