import PillButton from "./PillButton";

interface DeleteConfirmProps {
  title: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Inline "are you sure" prompt shown in place of a recents row's title. */
export default function DeleteConfirm({ title, onConfirm, onCancel }: DeleteConfirmProps) {
  return (
    <div role="alertdialog" aria-label={`Delete ${title}?`} className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-sm text-slate-200">
      <span className="min-w-0 break-words">Delete “{title}” from disk? This cannot be undone.</span>
      <PillButton className="bg-red-700 ring-red-600 hover:bg-red-600" onClick={onConfirm}>Delete</PillButton>
      <PillButton onClick={onCancel}>Cancel</PillButton>
    </div>
  );
}
