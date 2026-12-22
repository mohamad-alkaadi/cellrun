"use client";

import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { fetchProject, saveProject } from "@/lib/api/projects-client";
import type { Notebook, NotebookDoc } from "@/lib/notebook/types";
import { AUTOSAVE_MS, classifySaveError, type Conflict, type SaveStatus } from "@/lib/project/save-outcome";
import type { ProjectMeta } from "@/lib/storage/types";

interface ProjectContextValue {
  persisted: boolean;
  id: string;
  title: string;
  status: SaveStatus;
  error: string | null;
  conflict: Conflict | null;
  loaded: { doc: NotebookDoc; version: number };
  setTitle: (title: string) => void;
  notifyChange: (doc: NotebookDoc) => void;
  save: () => Promise<boolean>;
  isDirty: () => boolean;
  cancelAutosave: () => void;
  reloadFromDisk: () => Promise<void>;
  overwriteDisk: () => Promise<void>;
}

const NOOP_DOC: NotebookDoc = { language: "c", cells: [] };
const FALLBACK: ProjectContextValue = {
  persisted: false, id: "", title: "", status: "saved", error: null, conflict: null,
  loaded: { doc: NOOP_DOC, version: 0 }, setTitle: () => {}, notifyChange: () => {},
  save: async () => true, isDirty: () => false, cancelAutosave: () => {}, reloadFromDisk: async () => {}, overwriteDisk: async () => {},
};

const ProjectContext = createContext<ProjectContextValue>(FALLBACK);

interface ProjectProviderProps {
  initial: { meta: ProjectMeta; notebook: Notebook };
  children: ReactNode;
}

/** Owns the saved-notebook identity: title, disk revision, save status, auto-save timer and conflict handling. */
export function ProjectProvider({ initial, children }: ProjectProviderProps) {
  const [title, setTitleState] = useState(initial.meta.title);
  const [status, setStatusState] = useState<SaveStatus>("saved");
  const statusRef = useRef<SaveStatus>("saved");
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<Conflict | null>(null);
  const [loaded, setLoaded] = useState({ doc: { language: initial.notebook.language, cells: initial.notebook.cells }, version: 0 });
  const id = initial.meta.id;
  const docRef = useRef<NotebookDoc>(loaded.doc);
  const titleRef = useRef(initial.meta.title);
  const revision = useRef(initial.meta.revision);
  const edits = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const running = useRef<Promise<boolean> | null>(null);
  const again = useRef(false);
  const conflictRef = useRef<Conflict | null>(null);

  const setStatus = (next: SaveStatus) => {
    statusRef.current = next;
    setStatusState(next);
  };
  const schedule = () => {
    clearTimeout(timer.current);
    if (!conflictRef.current) timer.current = setTimeout(() => void save(), AUTOSAVE_MS);
  };
  const touch = () => {
    edits.current += 1;
    setStatus("unsaved");
    schedule();
  };
  const notifyChange = (doc: NotebookDoc) => {
    docRef.current = doc;
    touch();
  };
  const setTitle = (next: string) => {
    titleRef.current = next;
    setTitleState(next);
    touch();
  };
  const fail = (cause: unknown) => {
    const outcome = classifySaveError(cause);
    conflictRef.current = outcome.conflict;
    setConflict(outcome.conflict);
    setError(outcome.message);
    setStatus("failed");
  };
  const saved = (meta: ProjectMeta, sent: number) => {
    revision.current = meta.revision;
    conflictRef.current = null;
    setConflict(null);
    setError(null);
    setStatus(edits.current === sent ? "saved" : "unsaved");
    if (edits.current !== sent) schedule();
  };
  const run = async (overwrite: boolean): Promise<boolean> => {
    setStatus("saving");
    const sent = edits.current;
    const options = { expectedRevision: revision.current, overwrite, title: titleRef.current.trim() || undefined };
    let ok = true;
    try {
      saved(await saveProject(id, { version: 1, ...docRef.current }, options), sent);
    } catch (cause) {
      ok = false;
      fail(cause);
    }
    if (!again.current || conflictRef.current) return ok;
    again.current = false;
    return run(false);
  };
  const save = (overwrite = false): Promise<boolean> => {
    clearTimeout(timer.current);
    if (running.current) {
      again.current = true;
      return running.current;
    }
    running.current = run(overwrite).finally(() => (running.current = null));
    return running.current;
  };
  const overwriteDisk = async (): Promise<void> => void (await save(true));
  const reloadFromDisk = async (): Promise<void> => {
    try {
      const { meta, notebook } = await fetchProject(id);
      const doc = { language: notebook.language, cells: notebook.cells };
      clearTimeout(timer.current);
      docRef.current = doc;
      revision.current = meta.revision;
      titleRef.current = meta.title;
      conflictRef.current = null;
      setTitleState(meta.title);
      setConflict(null);
      setError(null);
      setStatus("saved");
      setLoaded((prev) => ({ doc, version: prev.version + 1 }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not reload the notebook.");
    }
  };

  const value: ProjectContextValue = {
    persisted: true, id, title, status, error, conflict, loaded, setTitle, notifyChange,
    save: () => save(), isDirty: () => statusRef.current !== "saved", cancelAutosave: () => clearTimeout(timer.current), reloadFromDisk, overwriteDisk,
  };
  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>;
}

/** Reads the project context; without a provider the notebook behaves as unsaved scratch (no persistence UI). */
export function useProject(): ProjectContextValue {
  return useContext(ProjectContext);
}
