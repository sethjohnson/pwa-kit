import fs from "node:fs";
import { stat } from "node:fs/promises";
export async function getBuildStamp(indexHtmlPath) {
    const info = await stat(indexHtmlPath).catch(() => null);
    return info?.mtimeMs ?? 0;
}
export function getBuildStampSync(indexHtmlPath) {
    try {
        return fs.statSync(indexHtmlPath).mtimeMs;
    }
    catch {
        return 0;
    }
}
export function createFreshnessHandler(options) {
    return async (_req, res) => {
        const build = await getBuildStamp(options.indexHtmlPath);
        const extra = options.extra ? await options.extra() : undefined;
        const payload = JSON.stringify(extra ? { build, ...extra } : { build });
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        res.end(payload);
    };
}
//# sourceMappingURL=freshness.js.map