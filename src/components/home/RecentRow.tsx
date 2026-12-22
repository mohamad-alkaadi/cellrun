import { useState } from "react";
import Link from "next/link";
import LanguageStamp from "@/components/common/badges/LanguageStamp";
import { useHome } from "@/context/HomeContext";
import { formatUpdated } from "@/lib/home/recents";
import type { ProjectMeta } from "@/lib/storage/types";
import DeleteConfirm from "./DeleteConfirm";
import RenameInput from "./RenameInput";
import RowMenu from "./RowMenu";

/** One recent notebook: language stamp, title link, date and the row menu (with inline rename and delete confirmation). */
export default function RecentRow({ project }: { project: ProjectMeta }) {
  const { rename, remove, exportOne } = useHome();
  const [mode, setMode] = useState<"view" | "rename" | "delete">("view");
  const back = () => setMode("view");

  return (
    <li data-testid="recent" className="flex items-center gap-3 border-b border-l-2 border-b-rule border-l-transparent px-2 py-2.5 hover:border-l-accent hover:bg-sheet">
      <LanguageStamp language={project.language} className="w-12 text-ink" />
      {mode === "rename" && <RenameInput initial={project.title} onSubmit={(title) => rename(project.id, title)} onCancel={back} />}
      {mode === "delete" && <DeleteConfirm title={project.title} onConfirm={() => void remove(project.id)} onCancel={back} />}
      {mode === "view" && (
        <>
          <Link href={`/notebook/${project.id}`} className="min-w-0 flex-1 truncate text-sm font-medium text-ink hover:underline">
            {project.title}
          </Link>
          <time dateTime={project.updatedAt} suppressHydrationWarning className="hidden shrink-0 font-mono text-xs text-graphite tabular sm:block">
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
