import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import PageMessage from "@/components/common/pages/PageMessage";
import NotebookWorkspace from "@/components/notebook/NotebookWorkspace";
import { ProjectProvider } from "@/context/ProjectContext";
import { ToolchainProvider } from "@/context/ToolchainContext";
import { checkLocalHost } from "@/lib/api/guard-origin";
import { PREFS_COOKIE, parsePrefs } from "@/lib/editor/prefs";
import { getLanguageAvailability } from "@/lib/runners/availability";
import { StorageError, toStorageError } from "@/lib/storage/errors";
import { loadProject } from "@/lib/storage/store";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  if (checkLocalHost(await headers())) return <PageMessage title="Not available" message="This page can only be opened from this computer." />;
  const { id } = await params;
  const project = await loadProject(id).catch((error: unknown) => toStorageError(error));
  if (project instanceof StorageError) {
    if (project.code === "not_found") notFound();
    return <PageMessage title="Could not open this notebook" message={project.message} />;
  }
  const availability = await getLanguageAvailability();
  const editorPrefs = parsePrefs((await cookies()).get(PREFS_COOKIE)?.value);
  return (
    <ToolchainProvider initial={availability}>
      <ProjectProvider initial={{ meta: project.meta, notebook: project.notebook }}>
        <NotebookWorkspace editorPrefs={editorPrefs} />
      </ProjectProvider>
    </ToolchainProvider>
  );
}
