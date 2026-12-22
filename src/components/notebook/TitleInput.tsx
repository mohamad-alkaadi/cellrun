import { useProject } from "@/context/ProjectContext";

/** Editable notebook title; every change goes through the project context so auto-save picks it up. */
export default function TitleInput() {
  const { persisted, title, setTitle } = useProject();
  if (!persisted) return null;
  return (
    <input
      type="text"
      aria-label="Notebook title"
      value={title}
      maxLength={100}
      onChange={(event) => setTitle(event.target.value)}
      className="min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-2 py-1 text-base font-semibold text-slate-900 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:outline-none sm:max-w-md"
    />
  );
}
