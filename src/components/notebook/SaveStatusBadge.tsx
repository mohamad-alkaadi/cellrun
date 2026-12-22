import { useProject } from "@/context/ProjectContext";
import { SAVE_LABELS, type SaveStatus } from "@/lib/project/save-outcome";

const TONES: Record<SaveStatus, string> = {
  saved: "bg-emerald-100 text-emerald-800",
  unsaved: "bg-amber-100 text-amber-800",
  saving: "bg-slate-200 text-slate-700",
  failed: "bg-red-100 text-red-800",
};

/** Small badge showing Saved / Unsaved / Saving… / Save failed. */
export default function SaveStatusBadge() {
  const { persisted, status } = useProject();
  if (!persisted) return null;
  return (
    <span role="status" aria-label="Save status" data-status={status} className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${TONES[status]}`}>
      {SAVE_LABELS[status]}
    </span>
  );
}
