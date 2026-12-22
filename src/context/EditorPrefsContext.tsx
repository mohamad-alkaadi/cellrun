"use client";

import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { DEFAULT_PREFS, prefsCookie, type EditorPrefs } from "@/lib/editor/prefs";

type Listener = (prefs: EditorPrefs) => void;

interface EditorPrefsContextValue {
  prefs: EditorPrefs;
  toggleVim: () => void;
  toggleLineNumbers: () => void;
  toggleAutoClose: () => void;
  toggleSuggestions: () => void;
  /** Lets mounted editors react to a change without re-creating themselves. */
  subscribe: (listener: Listener) => () => void;
}

const EditorPrefsContext = createContext<EditorPrefsContextValue | null>(null);

/** Holds the editor preferences (Vim, line numbers, auto-close, suggestions); the initial value comes from a cookie read on the server. */
export function EditorPrefsProvider({ children, initial = DEFAULT_PREFS }: { children: ReactNode; initial?: EditorPrefs }) {
  const [prefs, setPrefs] = useState(initial);
  const current = useRef(initial);
  const listeners = useRef(new Set<Listener>());

  const update = (change: Partial<EditorPrefs>) => {
    const next = { ...current.current, ...change };
    current.current = next;
    setPrefs(next);
    document.cookie = prefsCookie(next);
    listeners.current.forEach((listener) => listener(next));
  };
  const subscribe = (listener: Listener) => {
    listeners.current.add(listener);
    return () => void listeners.current.delete(listener);
  };
  const value: EditorPrefsContextValue = {
    prefs,
    subscribe,
    toggleVim: () => update({ vim: !current.current.vim }),
    toggleLineNumbers: () => update({ lineNumbers: !current.current.lineNumbers }),
    toggleAutoClose: () => update({ autoCloseBrackets: !current.current.autoCloseBrackets }),
    toggleSuggestions: () => update({ suggestions: !current.current.suggestions }),
  };
  return <EditorPrefsContext.Provider value={value}>{children}</EditorPrefsContext.Provider>;
}

/** Reads the editor preferences; must be used under EditorPrefsProvider. */
export function useEditorPrefs(): EditorPrefsContextValue {
  const ctx = useContext(EditorPrefsContext);
  if (!ctx) throw new Error("useEditorPrefs must be used within EditorPrefsProvider");
  return ctx;
}
