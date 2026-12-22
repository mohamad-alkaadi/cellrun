"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { createEmptyProject, fetchProject, importProject, ProjectApiError, removeProject } from "@/lib/api/projects-client";
import { defaultTitle, filterProjects, RECENTS_PREVIEW, safeFileName, titleFromFileName } from "@/lib/home/recents";
import { renameKeepingContent } from "@/lib/home/rename";
import type { RecentsSnapshot } from "@/lib/home/load-recents";
import { downloadNotebook, parseNotebookText, readNotebookFile } from "@/lib/notebook/io";
import type { Language } from "@/lib/runners/types";
import type { ProjectMeta } from "@/lib/storage/types";
import { LANGUAGE_LABELS } from "@/lib/toolchains/status";

interface HomeContextValue {
  visible: ProjectMeta[];
  total: number;
  skipped: number;
  query: string;
  showAll: boolean;
  hasMore: boolean;
  busy: boolean;
  error: string | null;
  shortcutsOpen: boolean;
  setQuery: (query: string) => void;
  toggleShowAll: () => void;
  openShortcuts: () => void;
  closeShortcuts: () => void;
  createNotebook: (language: Language) => Promise<void>;
  importFile: (file: File) => Promise<void>;
  rename: (id: string, title: string) => Promise<boolean>;
  remove: (id: string) => Promise<void>;
  exportOne: (id: string) => Promise<void>;
}

const HomeContext = createContext<HomeContextValue | null>(null);

const messageOf = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);

/** Provides the recents list, search, and the create / import / rename / delete / export actions of the home page. */
export function HomeProvider({ initial, children }: { initial: RecentsSnapshot; children: ReactNode }) {
  const router = useRouter();
  const [projects, setProjects] = useState(initial.projects);
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(initial.error);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const matches = filterProjects(projects, query);
  const open = (id: string) => router.push(`/notebook/${id}`);
  const run = async (job: () => Promise<void>, fallback: string) => {
    setBusy(true);
    setError(null);
    try {
      await job();
    } catch (cause) {
      setError(messageOf(cause, fallback));
      setBusy(false);
    }
  };
  const createNotebook = (language: Language) =>
    run(async () => open((await createEmptyProject(defaultTitle(LANGUAGE_LABELS[language]), language)).id), "Could not create the notebook.");
  const importFile = (file: File) =>
    run(async () => {
      const parsed = parseNotebookText(await readNotebookFile(file));
      if (!parsed.ok) throw new Error(parsed.error);
      open((await importProject(titleFromFileName(file.name), parsed.value)).id);
    }, "Could not import the notebook.");
  const rename = async (id: string, title: string): Promise<boolean> => {
    const current = projects.find((p) => p.id === id);
    if (!current) return false;
    try {
      const meta = await renameKeepingContent(id, title, current.revision);
      setProjects((prev) => prev.map((p) => (p.id === id ? meta : p)));
      setError(null);
      return true;
    } catch (cause) {
      setError(messageOf(cause, "Could not rename the notebook."));
      return false;
    }
  };
  const remove = async (id: string) => {
    try {
      await removeProject(id);
    } catch (cause) {
      if (!(cause instanceof ProjectApiError && cause.status === 404)) return setError(messageOf(cause, "Could not delete the notebook."));
    }
    setProjects((prev) => prev.filter((p) => p.id !== id));
  };
  const exportOne = async (id: string) => {
    try {
      const { meta, notebook } = await fetchProject(id);
      downloadNotebook(notebook, safeFileName(meta.title));
    } catch (cause) {
      setError(messageOf(cause, "Could not export the notebook."));
    }
  };

  const value: HomeContextValue = {
    visible: showAll || query.trim() ? matches : matches.slice(0, RECENTS_PREVIEW),
    total: projects.length, skipped: initial.skipped, query, showAll, hasMore: !query.trim() && matches.length > RECENTS_PREVIEW,
    busy, error, shortcutsOpen, setQuery, toggleShowAll: () => setShowAll((v) => !v),
    openShortcuts: () => setShortcutsOpen(true), closeShortcuts: () => setShortcutsOpen(false),
    createNotebook, importFile, rename, remove, exportOne,
  };
  return <HomeContext.Provider value={value}>{children}</HomeContext.Provider>;
}

/** Reads the home context; must be used under HomeProvider. */
export function useHome(): HomeContextValue {
  const ctx = useContext(HomeContext);
  if (!ctx) throw new Error("useHome must be used within HomeProvider");
  return ctx;
}
