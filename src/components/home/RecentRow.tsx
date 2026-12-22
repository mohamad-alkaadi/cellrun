import { useState } from "react";
import Link from "next/link";
import { useHome } from "@/context/HomeContext";
import { formatUpdated } from "@/lib/home/recents";
import type { ProjectMeta } from "@/lib/storage/types";
import { LANGUAGE_LABELS } from "@/lib/toolchains/status";
import DeleteConfirm from "./DeleteConfirm";
import RenameInput from "./RenameInput";
import RowMenu from "./RowMenu";

/** One recent notebook: language badge, title link, date and the row menu (with inline rename and delete confirmation). */
export default function RecentRow({ project }: { project: ProjectMeta }) {
  const { rename, remove, exportOne } = useHome();
  const [mode, setMode] = useState<"view" | "rename" | "delete">("view");
  const back = () => setMode("view");

  return (
    <li data-testid="recent" className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-slate-900">
      <span className="w-20 shrink-0 rounded-md bg-slate-800 px-2 py-1 text-center text-xs font-semibold text-indigo-300">
        {LANGUAGE_LABELS[project.language]}
      </span>
      {mode === "rename" && <RenameInput initial={project.title} onSubmit={(title) => rename(project.id, title)} onCancel={back} />}
      {mode === "delete" && <DeleteConfirm title={project.title} onConfirm={() => void remove(project.id)} onCancel={back} />}
      {mode === "view" && (
        <>
          <Link href={`/notebook/${project.id}`} className="min-w-0 flex-1 truncate text-sm font-medium text-slate-100 hover:underline">
            {project.title}
          </Link>
          <time dateTime={project.updatedAt} suppressHydrationWarning className="hidden shrink-0 text-xs text-slate-400 sm:block">
            {formatUpdated(project.updatedAt)}
          </time>
          <RowMenu
            id={project.id}
            title={project.title}
            onRename={() => setMode("rename")}
            onExport={() => void exportOne(project.id)}
            onDelete={() => setMode("delete")}
          />
        </>
      )}
    </li>
  );
}
