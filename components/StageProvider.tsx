"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { isStageId, type CategoryId, type StageId } from "@/content/types";

export type CategoryFilter = CategoryId | "all";

interface StageContextValue {
  stage: StageId;
  category: CategoryFilter;
  /** Schimbă etapa fără derulare (taburi). */
  selectStage: (id: StageId) => void;
  setCategory: (category: CategoryFilter) => void;
  /** Schimbă etapa și derulează la secțiunea cu etape. */
  goToStage: (id: StageId) => void;
  /** Alege categoria și derulează la secțiunea cu etape. */
  goToCategory: (category: CategoryId) => void;
}

const StageContext = createContext<StageContextValue | null>(null);

export const EXPLORER_SECTION_ID = "etape";
const HASH_PREFIX = "#etapa-";

function scrollToExplorer() {
  const section = document.getElementById(EXPLORER_SECTION_ID);
  if (!section) return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  section.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
}

function writeHash(id: StageId) {
  window.history.replaceState(null, "", `${HASH_PREFIX}${id}`);
}

export function StageProvider({ children }: { children: ReactNode }) {
  const [stage, setStage] = useState<StageId>("3-5");
  const [category, setCategory] = useState<CategoryFilter>("all");

  // Link direct de tipul /#etapa-7-11 (și linkurile din subsol).
  useEffect(() => {
    const syncFromHash = () => {
      const { hash } = window.location;
      if (!hash.startsWith(HASH_PREFIX)) return;
      const id = hash.slice(HASH_PREFIX.length);
      if (isStageId(id)) {
        setStage(id);
        scrollToExplorer();
      }
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  const selectStage = useCallback((id: StageId) => {
    setStage(id);
    writeHash(id);
  }, []);

  const goToStage = useCallback((id: StageId) => {
    setStage(id);
    writeHash(id);
    scrollToExplorer();
  }, []);

  const goToCategory = useCallback((next: CategoryId) => {
    setCategory(next);
    scrollToExplorer();
  }, []);

  const value = useMemo(
    () => ({ stage, category, selectStage, setCategory, goToStage, goToCategory }),
    [stage, category, selectStage, goToStage, goToCategory],
  );

  return <StageContext.Provider value={value}>{children}</StageContext.Provider>;
}

export function useStage(): StageContextValue {
  const context = useContext(StageContext);
  if (!context) {
    throw new Error("useStage trebuie folosit în interiorul <StageProvider>.");
  }
  return context;
}
