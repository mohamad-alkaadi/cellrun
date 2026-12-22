import { render } from "@testing-library/react";
import NotebookWorkspace from "@/components/notebook/NotebookWorkspace";
import { ProjectProvider } from "@/context/ProjectContext";
import type { Notebook } from "@/lib/notebook/types";

export const ID = "nb-11111111-1111-1111-1111-111111111111";
export const SAVED: Notebook = { version: 1, language: "go", cells: [{ id: "c1", type: "code", source: "fmt.Println(1)" }] };

/** Renders the saved-notebook editor exactly like /notebook/[id] does (without the server page). */
export function renderProject(notebook: Notebook = SAVED, title = "My notebook") {
  const meta = { id: ID, title, language: notebook.language, cellCount: notebook.cells.length, revision: 1, updatedAt: "2026-01-01T00:00:00.000Z" };
  return render(
    <ProjectProvider initial={{ meta, notebook }}>
      <NotebookWorkspace />
    </ProjectProvider>,
  );
}
