import { appendFile, mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { readRequestBody } from "./http.js";
const DEFAULT_MAX_BYTES = 5 * 1024 * 1024;
const DEFAULT_KEEP_LINES = 4000;
export function createDebugLogSink(options) {
    const { logFile } = options;
    const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
    const keepLines = options.keepLines ?? DEFAULT_KEEP_LINES;
    const logsDir = path.dirname(logFile);
    const rotateIfLarge = async () => {
        const size = await stat(logFile)
            .then((s) => s.size)
            .catch(() => 0);
        if (size <= maxBytes)
            return;
        const raw = await readFile(logFile, "utf-8").catch(() => "");
        const lines = raw.split("\n").filter(Boolean);
        const kept = lines.slice(-keepLines);
        await writeFile(logFile, kept.length ? `${kept.join("\n")}\n` : "");
    };
    const append = async (type, data) => {
        await mkdir(logsDir, { recursive: true });
        await appendFile(logFile, `${JSON.stringify({ ts: Date.now(), type, data })}\n`);
        await rotateIfLarge();
    };
    const readTail = async (tail = 200) => {
        const clamped = Math.max(1, Math.min(2000, tail));
        const raw = await readFile(logFile, "utf-8").catch(() => "");
        return raw.split("\n").filter(Boolean).slice(-clamped);
    };
    const clear = async () => {
        await mkdir(logsDir, { recursive: true });
        await rename(logFile, `${logFile}.${Date.now()}.bak`).catch(() => { });
    };
    return { logFile, append, readTail, clear };
}
export function createDebugLogHandler(sink, options = {}) {
    const maxBodyBytes = options.maxBodyBytes ?? 512 * 1024;
    return async (req, res) => {
        try {
            if (req.method === "POST") {
                const parsed = JSON.parse(await readRequestBody(req, maxBodyBytes));
                const events = Array.isArray(parsed) ? parsed : [parsed];
                for (const e of events) {
                    const { type, data } = e;
                    if (typeof type === "string" && type) {
                        await sink.append(type, data);
                    }
                }
                res.statusCode = 204;
                res.end();
                return;
            }
            if (req.method === "GET") {
                const url = new URL(req.url ?? "", "http://localhost");
                const tail = Number(url.searchParams.get("tail")) || 200;
                const lines = await sink.readTail(tail);
                res.setHeader("Content-Type", "application/json; charset=utf-8");
                res.end(`[${lines.join(",")}]`);
                return;
            }
            if (req.method === "DELETE") {
                await sink.clear();
                res.statusCode = 204;
                res.end();
                return;
            }
            res.statusCode = 405;
            res.end("Method Not Allowed");
        }
        catch (err) {
            res.statusCode = 400;
            res.end(err instanceof Error ? err.message : String(err));
        }
    };
}
//# sourceMappingURL=debugLogServer.js.map