export interface DebugLogOptions {
    enabled: boolean;
    endpoint?: string;
    flushMs?: number;
    batchSize?: number;
    immediateTypes?: string[];
    autoInitListeners?: boolean;
}
export interface DebugLogger {
    enabled: boolean;
    logEvent: (type: string, data?: unknown) => void;
    setStatus: (patch: Record<string, unknown>) => void;
    flush: () => void;
    initGlobalListeners: () => void;
}
export declare function createDebugLog(options: DebugLogOptions): DebugLogger;
//# sourceMappingURL=debugLog.d.ts.map