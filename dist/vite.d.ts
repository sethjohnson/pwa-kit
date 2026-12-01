import type { Plugin } from "vite";
import { type DebugLogSink } from "./debugLogServer.js";
/** Returns Vite's client source with reconnect-reload skipped in installed PWAs. */
export declare function patchViteClient(code: string): string;
export declare function standaloneNoReloadPlugin(): Plugin;
export interface DebugLogPluginOptions {
    logFile: string;
    route?: string;
    maxBytes?: number;
    keepLines?: number;
    sink?: DebugLogSink;
}
export declare function debugLogPlugin(options: DebugLogPluginOptions): Plugin;
//# sourceMappingURL=vite.d.ts.map