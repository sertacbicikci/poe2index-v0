"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Bookmark } from "lucide-react";
import type { BuildDefinition } from "@poe2/core";

const storageKey = "poe2.saved-guides";
const SavedContext = createContext<{ ids: string[]; toggle: (id: string) => void }>({ ids: [], toggle: () => {} });

function loadSaved(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (Array.isArray(value)) return value.filter(id => typeof id === "string");
  } catch { /* Private storage may be unavailable. */ }
  return [];
}

export function SavedBuildsProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    setIds(loadSaved());
    const sync = (event: StorageEvent) => {
      if (!event.key || event.key === storageKey) setIds(loadSaved());
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const toggle = (id: string) => {
    const next = ids.includes(id) ? ids.filter(entry => entry !== id) : [...ids, id];
    setIds(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); }
    catch { setTemporary(true); }
  };
  return <SavedContext.Provider value={{ ids, toggle }}>
    {children}
    {temporary && <button className="save-notice" onClick={() => setTemporary(false)}>Storage unavailable. Saves last until refresh. ×</button>}
  </SavedContext.Provider>;
}

export function useSavedBuilds() { return useContext(SavedContext).ids; }

export function SaveBuild({ build }: { build: BuildDefinition }) {
  const { ids, toggle } = useContext(SavedContext);
  const saved = ids.includes(build.id);
  const label = (saved ? "Unsave " : "Save ") + build.name;
  return <button className="save-guide" type="button" aria-label={label} title={label} aria-pressed={saved} onClick={() => toggle(build.id)}>
    <Bookmark size={17} strokeWidth={1.8} fill={saved ? "currentColor" : "none"}/>
  </button>;
}
