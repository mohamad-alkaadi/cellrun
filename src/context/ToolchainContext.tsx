"use client";

import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { fetchToolchains } from "@/lib/api/client";
import type { LanguageAvailability } from "@/lib/runners/availability-types";
import { LANGUAGES, type Language } from "@/lib/runners/types";
import { missingLanguages, toAvailabilityMap } from "@/lib/toolchains/status";

interface ToolchainContextValue {
  availability: Record<Language, LanguageAvailability>;
  missing: Language[];
  guideOpen: boolean;
  guideFocus: Language | null;
  rechecking: boolean;
  recheckError: string | null;
  isAvailable: (language: Language) => boolean;
  openGuide: (focus?: Language) => void;
  closeGuide: () => void;
  recheck: () => Promise<void>;
}

const ALL_INSTALLED = toAvailabilityMap(LANGUAGES.map((language) => ({ language, available: true })));
const FALLBACK: ToolchainContextValue = {
  availability: ALL_INSTALLED, missing: [], guideOpen: false, guideFocus: null, rechecking: false, recheckError: null,
  isAvailable: () => true, openGuide: () => {}, closeGuide: () => {}, recheck: async () => {},
};

const ToolchainContext = createContext<ToolchainContextValue>(FALLBACK);

/** Provides which languages are installed, the install-guide modal state and the re-check action. */
export function ToolchainProvider({ initial, children }: { initial: LanguageAvailability[]; children: ReactNode }) {
  const [list, setList] = useState(initial);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideFocus, setGuideFocus] = useState<Language | null>(null);
  const [rechecking, setRechecking] = useState(false);
  const [recheckError, setRecheckError] = useState<string | null>(null);
  const opener = useRef<HTMLElement | null>(null);

  const availability = toAvailabilityMap(list);
  const openGuide = (focus?: Language) => {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setGuideFocus(focus ?? null);
    setGuideOpen(true);
  };
  const closeGuide = () => {
    setGuideOpen(false);
    opener.current?.focus();
    opener.current = null;
  };
  const recheck = async () => {
    setRechecking(true);
    try {
      setList(await fetchToolchains(true));
      setRecheckError(null);
    } catch (error) {
      setRecheckError(error instanceof Error ? error.message : "Could not check toolchains.");
    }
    setRechecking(false);
  };

  const value = {
    availability, missing: missingLanguages(availability), guideOpen, guideFocus, rechecking, recheckError,
    isAvailable: (language: Language) => availability[language].available, openGuide, closeGuide, recheck,
  };
  return <ToolchainContext.Provider value={value}>{children}</ToolchainContext.Provider>;
}

/** Reads the toolchain context; without a provider every language counts as installed. */
export function useToolchains(): ToolchainContextValue {
  return useContext(ToolchainContext);
}
