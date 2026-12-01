import { type Dispatch, type SetStateAction } from "react";
export declare const DRAFT_TTL_MS: number;
export interface DraftStorage {
    prefix: string;
    ttlMs: number;
    loadDraft: <T>(key: string, fallback: T, now?: number) => T;
    saveDraft: <T>(key: string, value: T, now?: number) => void;
    clearDraft: (key: string) => void;
    clearDraftsWithPrefix: (prefix: string) => void;
    useDraftState: <T>(key: string, initial: T) => [T, Dispatch<SetStateAction<T>>, () => void];
}
export declare function createDraftStorage(prefix: string, ttlMs?: number): DraftStorage;
export declare const loadDraft: <T>(key: string, fallback: T, now?: number) => T, saveDraft: <T>(key: string, value: T, now?: number) => void, clearDraft: (key: string) => void, clearDraftsWithPrefix: (prefix: string) => void, useDraftState: <T>(key: string, initial: T) => [T, Dispatch<SetStateAction<T>>, () => void];
//# sourceMappingURL=draft.d.ts.map