import { useState, type KeyboardEvent } from "react";

interface RenameInputProps {
  initial: string;
  onSubmit: (title: string) => Promise<boolean>;
  onCancel: () => void;
}

const focusOnMount = (el: HTMLInputElement | null) => el?.select();

/** Inline title editor: Enter saves, Esc cancels. */
export default function RenameInput({ initial, onSubmit, onCancel }: RenameInputProps) {
  const [value, setValue] = useState(initial);
  const submit = async () => {
    const title = value.trim();
    if (!title || title === initial) return onCancel();
    if (await onSubmit(title)) onCancel();
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") void submit();
    if (event.key === "Escape") onCancel();
  };
  return (
    <input
      ref={focusOnMount}
      aria-label="Notebook title"
      value={value}
      maxLength={100}
      onChange={(event) => setValue(event.target.value)}
      onKeyDown={handleKeyDown}
      onBlur={() => void submit()}
      className="min-w-0 flex-1 rounded-md bg-slate-950 px-2 py-1 text-sm text-slate-100 ring-1 ring-indigo-400 focus:outline-none"
    />
  );
}
