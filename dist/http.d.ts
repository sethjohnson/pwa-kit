import type { IncomingMessage } from "node:http";
export declare const MIME_TYPES: Record<string, string>;
export declare function mimeForPath(filePath: string): string;
export declare class PayloadTooLargeError extends Error {
    readonly statusCode = 413;
    readonly code = "PAYLOAD_TOO_LARGE";
    constructor(message?: string);
}
export declare class InvalidJsonError extends SyntaxError {
    readonly statusCode = 400;
    readonly code = "INVALID_JSON";
    constructor(message?: string);
}
export interface ReadableBodyLike {
    on(event: string, listener: (...args: any[]) => void): unknown;
    destroy?: () => unknown;
}
export declare function readRequestBody(req: IncomingMessage | ReadableBodyLike, maxBytes?: number): Promise<string>;
export interface ReadJsonOptions {
    maxBytes?: number;
    allowEmpty?: boolean;
}
export declare function readJsonBody<T = unknown>(req: IncomingMessage | ReadableBodyLike, options?: ReadJsonOptions): Promise<T>;
//# sourceMappingURL=http.d.ts.map