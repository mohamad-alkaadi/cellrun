"use client";

import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { DEFAULT_THEME, oppositeTheme, themeCookie, type Theme } from "@/lib/theme/theme";

type Listener = (theme: Theme) => void;

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
  /** Lets mounted editors follow the theme without being re-created. */
  subscribe: (listener: Listener) => () => void;
}

const FALLBACK: ThemeContextValue = { theme: DEFAULT_THEME, toggleTheme: () => {}, subscribe: () => () => {} };

const ThemeContext = createContext<ThemeContextValue>(FALLBACK);

/** Holds the colour theme; the initial value comes from a cookie read on the server (no flash, no effects). */
export function ThemeProvider({ children, initial = DEFAULT_THEME }: { children: ReactNode; initial?: Theme }) {
  const [theme, setTheme] = useState<Theme>(initial);
  const current = useRef(initial);
  const listeners = useRef(new Set<Listener>());

  const toggleTheme = () => {
    const next = oppositeTheme(current.current);
    current.current = next;
    document.documentElement.dataset.theme = next;
    document.cookie = themeCookie(next);
    setTheme(next);
    listeners.current.forEach((listener) => listener(next));
  };
  const subscribe = (listener: Listener) => {
    listeners.current.add(listener);
    return () => void listeners.current.delete(listener);
  };
  return <ThemeContext.Provider value={{ theme, toggleTheme, subscribe }}>{children}</ThemeContext.Provider>;
}

/** Reads the colour theme; without a provider it behaves as the default dark theme with a no-op toggle. */
export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
