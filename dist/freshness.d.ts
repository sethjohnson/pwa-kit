import type { IncomingMessage, ServerResponse } from "node:http";
export declare function getBuildStamp(indexHtmlPath: string): Promise<number>;
export declare function getBuildStampSync(indexHtmlPath: string): number;
export interface FreshnessHandlerOptions {
    indexHtmlPath: string;
    extra?: () => Promise<Record<string, unknown>> | Record<string, unknown>;
}
export declare function createFreshnessHandler(options: FreshnessHandlerOptions): (req: IncomingMessage, res: ServerResponse) => Promise<void>;
//# sourceMappingURL=freshness.d.ts.map