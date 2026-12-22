"use client";

import { createContext, useContext, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useEditorPrefs } from "./EditorPrefsContext";
import { useExecution } from "./ExecutionContext";
import { useNotebook } from "./NotebookContext";
import { useProject } from "./ProjectContext";
import { handleEditorKey, handleRootKey, type FocusTarget, type ShortcutDeps } from "./shortcut-handlers";
import { focusCellNow } from "./focus-dom";

interface ShortcutContextValue {
  chordSince: number | null;
  helpOpen: boolean;
  openHelp: () => void;
  closeHelp: () => void;
  cellRef: (id: string) => (el: HTMLElement | null) => void;
  editorRef: (id: string) => (el: HTMLElement | null) => void;
  setActiveId: (id: string) => void;
  onRootKeyDown: (e: KeyboardEvent<HTMLElement>) => void;
  onEditorKeyDown: (e: KeyboardEvent<HTMLTextAreaElement>) => void;
}

const ShortcutContext = createContext<ShortcutContextValue | null>(null);

/** Provides shortcut state (chord, cheatsheet, active cell) and the key handlers. */
export function ShortcutProvider({ children }: { children: ReactNode }) {
  const nb = useNotebook();
  const ex = useExecution();
  const project = useProject();
  const { toggleLineNumbers } = useEditorPrefs();
  const [chordSince, setChordSince] = useState<number | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const pending = useRef<{ id: string; target: FocusTarget } | null>(null);
  const opener = useRef<HTMLElement | null>(null);

  const openHelp = () => {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setHelpOpen(true);
  };
  const closeHelp = () => {
    setHelpOpen(false);
    opener.current?.focus();
    opener.current = null;
  };
  const queueFocus = (id: string, target: FocusTarget) => {
    pending.current = { id, target };
  };
  const focusCell = (id: string, target: FocusTarget) => {
    queueFocus(id, target);
    if (focusCellNow(id, target)) pending.current = null;
  };
  const consume = (id: string, target: FocusTarget, el: HTMLElement | null) => {
    if (el && pending.current?.id === id && pending.current.target === target) {
      pending.current = null;
      el.focus();
    }
  };

  const deps: ShortcutDeps = {
    nb, ex, save: project.save, toggleLineNumbers, chordSince, helpOpen, activeId, setChordSince, queueFocus, focusCell,
    toggleHelp: helpOpen ? closeHelp : openHelp,
  };
  const value: ShortcutContextValue = {
    chordSince, helpOpen, openHelp, closeHelp, setActiveId,
    cellRef: (id) => (el) => consume(id, "cell", el),
    editorRef: (id) => (el) => consume(id, "editor", el),
    onRootKeyDown: (e) => handleRootKey(e, deps),
    onEditorKeyDown: (e) => handleEditorKey(e, deps),
  };
  return <ShortcutContext.Provider value={value}>{children}</ShortcutContext.Provider>;
}

/** Reads the shortcut context; must be used under ShortcutProvider. */
export function useShortcuts(): ShortcutContextValue {
  const ctx = useContext(ShortcutContext);
  if (!ctx) throw new Error("useShortcuts must be used within ShortcutProvider");
  return ctx;
}
