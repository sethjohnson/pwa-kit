import type { IncomingMessage, ServerResponse } from "node:http";
import { type ReadableBodyLike } from "./http.js";
export interface DebugLogSinkOptions {
    logFile: string;
    maxBytes?: number;
    keepLines?: number;
}
export interface DebugLogSink {
    logFile: string;
    append: (type: string, data?: unknown) => Promise<void>;
    readTail: (tail?: number) => Promise<string[]>;
    clear: () => Promise<void>;
}
export declare function createDebugLogSink(options: DebugLogSinkOptions): DebugLogSink;
export interface DebugLogHandlerOptions {
    maxBodyBytes?: number;
}
export declare function createDebugLogHandler(sink: DebugLogSink, options?: DebugLogHandlerOptions): (req: IncomingMessage & ReadableBodyLike, res: ServerResponse) => Promise<void>;
//# sourceMappingURL=debugLogServer.d.ts.map