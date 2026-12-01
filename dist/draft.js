import { useCallback, useEffect, useRef, useState } from "react";
export const DRAFT_TTL_MS = 6 * 60 * 60 * 1000;
export function createDraftStorage(prefix, ttlMs = DRAFT_TTL_MS) {
    const loadDraft = (key, fallback, now = Date.now()) => {
        try {
            const raw = localStorage.getItem(prefix + key);
            if (!raw)
                return fallback;
            const stored = JSON.parse(raw);
            if (typeof stored?.at !== "number" || now - stored.at > ttlMs) {
                localStorage.removeItem(prefix + key);
                return fallback;
            }
            return stored.value;
        }
        catch {
            return fallback;
        }
    };
    const saveDraft = (key, value, now = Date.now()) => {
        try {
            localStorage.setItem(prefix + key, JSON.stringify({ at: now, value }));
        }
        catch {
            // ignore storage quota errors
        }
    };
    const clearDraft = (key) => {
        try {
            localStorage.removeItem(prefix + key);
        }
        catch {
            // ignore storage errors
        }
    };
    const clearDraftsWithPrefix = (subPrefix) => {
        try {
            for (let i = localStorage.length - 1; i >= 0; i--) {
                const k = localStorage.key(i);
                if (k?.startsWith(prefix + subPrefix))
                    localStorage.removeItem(k);
            }
        }
        catch {
            // ignore storage errors
        }
    };
    const useDraftState = (key, initial) => {
        const [value, setValue] = useState(() => loadDraft(key, initial));
        const initialJson = useRef(JSON.stringify(initial));
        const initialValue = useRef(initial);
        const latest = useRef({ key, value });
        useEffect(() => {
            latest.current = { key, value };
            if (JSON.stringify(value) === initialJson.current)
                clearDraft(key);
            else
                saveDraft(key, value);
        }, [key, value]);
        useEffect(() => {
            const flush = () => {
                const { key: k, value: v } = latest.current;
                if (JSON.stringify(v) !== initialJson.current)
                    saveDraft(k, v);
            };
            const onVisibility = () => {
                if (document.visibilityState === "hidden")
                    flush();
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
//# sourceMappingURL=draft.js.map