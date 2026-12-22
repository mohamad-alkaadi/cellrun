"use client";

import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { fetchProject, importProject, saveProject } from "@/lib/api/projects-client";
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
  copy: { id: string; title: string } | null;
  loaded: { doc: NotebookDoc; version: number };
  setTitle: (title: string) => void;
  notifyChange: (doc: NotebookDoc) => void;
  save: () => Promise<void>;
  saveCopy: () => Promise<void>;
  reloadFromDisk: () => Promise<void>;
  overwriteDisk: () => Promise<void>;
}

const NOOP_DOC: NotebookDoc = { language: "c", cells: [] };
const FALLBACK: ProjectContextValue = {
  persisted: false, id: "", title: "", status: "saved", error: null, conflict: null, copy: null,
  loaded: { doc: NOOP_DOC, version: 0 }, setTitle: () => {}, notifyChange: () => {},
  save: async () => {}, saveCopy: async () => {}, reloadFromDisk: async () => {}, overwriteDisk: async () => {},
};

const ProjectContext = createContext<ProjectContextValue>(FALLBACK);

interface ProjectProviderProps {
  initial: { meta: ProjectMeta; notebook: Notebook };
  children: ReactNode;
}

/** Owns the saved-notebook identity: title, disk revision, save status, auto-save timer and conflict handling. */
export function ProjectProvider({ initial, children }: ProjectProviderProps) {
  const [title, setTitleState] = useState(initial.meta.title);
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<Conflict | null>(null);
  const [copy, setCopy] = useState<{ id: string; title: string } | null>(null);
  const [loaded, setLoaded] = useState({ doc: { language: initial.notebook.language, cells: initial.notebook.cells }, version: 0 });
  const id = initial.meta.id;
  const docRef = useRef<NotebookDoc>(loaded.doc);
  const titleRef = useRef(initial.meta.title);
  const revision = useRef(initial.meta.revision);
  const edits = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const inflight = useRef(false);
  const again = useRef(false);
  const conflictRef = useRef<Conflict | null>(null);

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
  const save = async (overwrite = false): Promise<void> => {
    clearTimeout(timer.current);
    if (inflight.current) {
      again.current = true;
      return;
    }
    inflight.current = true;
    setStatus("saving");
    const sent = edits.current;
    const options = { expectedRevision: revision.current, overwrite, title: titleRef.current.trim() || undefined };
    try {
      saved(await saveProject(id, { version: 1, ...docRef.current }, options), sent);
    } catch (cause) {
      fail(cause);
    }
    inflight.current = false;
    if (again.current && !conflictRef.current) {
      again.current = false;
      await save();
    }
  };
  const overwriteDisk = () => save(true);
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
  const saveCopy = async (): Promise<void> => {
    try {
      const name = `Copy of ${titleRef.current.trim() || "notebook"}`.slice(0, 100);
      const meta = await importProject(name, { version: 1, ...docRef.current });
      setCopy({ id: meta.id, title: meta.title });
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save a copy.");
    }
  };

  const value: ProjectContextValue = {
    persisted: true, id, title, status, error, conflict, copy, loaded, setTitle, notifyChange,
    save: () => save(), saveCopy, reloadFromDisk, overwriteDisk,
  };
  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>;
}

/** Reads the project context; without a provider the notebook behaves as unsaved scratch (no persistence UI). */
export function useProject(): ProjectContextValue {
  return useContext(ProjectContext);
}
