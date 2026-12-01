import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";

export const DRAFT_TTL_MS = 6 * 60 * 60 * 1000;

interface Stored<T> {
  at: number;
  value: T;
}

export interface DraftStorage {
  prefix: string;
  ttlMs: number;
  loadDraft: <T>(key: string, fallback: T, now?: number) => T;
  saveDraft: <T>(key: string, value: T, now?: number) => void;
  clearDraft: (key: string) => void;
  clearDraftsWithPrefix: (prefix: string) => void;
  useDraftState: <T>(key: string, initial: T) => [T, Dispatch<SetStateAction<T>>, () => void];
}

export function createDraftStorage(prefix: string, ttlMs = DRAFT_TTL_MS): DraftStorage {
  const loadDraft = <T,>(key: string, fallback: T, now = Date.now()): T => {
    try {
      const raw = localStorage.getItem(prefix + key);
      if (!raw) return fallback;
      const stored = JSON.parse(raw) as Stored<T>;
      if (typeof stored?.at !== "number" || now - stored.at > ttlMs) {
        localStorage.removeItem(prefix + key);
        return fallback;
      }
      return stored.value;
    } catch {
      return fallback;
    }
  };

  const saveDraft = <T,>(key: string, value: T, now = Date.now()): void => {
    try {
      localStorage.setItem(prefix + key, JSON.stringify({ at: now, value } satisfies Stored<T>));
    } catch {
      // ignore storage quota errors
    }
  };

  const clearDraft = (key: string): void => {
    try {
      localStorage.removeItem(prefix + key);
    } catch {
      // ignore storage errors
    }
  };

  const clearDraftsWithPrefix = (subPrefix: string): void => {
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k?.startsWith(prefix + subPrefix)) localStorage.removeItem(k);
      }
    } catch {
      // ignore storage errors
    }
  };

  const useDraftState = <T,>(key: string, initial: T): [T, Dispatch<SetStateAction<T>>, () => void] => {
    const [value, setValue] = useState<T>(() => loadDraft(key, initial));
    const initialJson = useRef(JSON.stringify(initial));
    const initialValue = useRef(initial);
    const latest = useRef({ key, value });

    useEffect(() => {
      latest.current = { key, value };
      if (JSON.stringify(value) === initialJson.current) clearDraft(key);
      else saveDraft(key, value);
    }, [key, value]);

    useEffect(() => {
      const flush = () => {
        const { key: k, value: v } = latest.current;
        if (JSON.stringify(v) !== initialJson.current) saveDraft(k, v);
      };
      const onVisibility = () => {
        if (document.visibilityState === "hidden") flush();
      };
      document.addEventListener("visibilitychange", onVisibility);
      window.addEventListener("pagehide", flush);
      return () => {
        document.removeEventListener("visibilitychange", onVisibility);
        window.removeEventListener("pagehide", flush);
      };
    }, []);

    const clear = useCallback(() => {
      setValue(initialValue.current);
      clearDraft(latest.current.key);
    }, []);

    return [value, setValue, clear];
  };

  return {
    prefix,
    ttlMs,
    loadDraft,
    saveDraft,
    clearDraft,
    clearDraftsWithPrefix,
    useDraftState,
  };
}

const defaultStorage = createDraftStorage("pwa:draft:");
export const { loadDraft, saveDraft, clearDraft, clearDraftsWithPrefix, useDraftState } = defaultStorage;
