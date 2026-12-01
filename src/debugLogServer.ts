import { appendFile, mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import path from "node:path";
import { readRequestBody, type ReadableBodyLike } from "./http.js";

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

const DEFAULT_MAX_BYTES = 5 * 1024 * 1024;
const DEFAULT_KEEP_LINES = 4000;

export function createDebugLogSink(options: DebugLogSinkOptions): DebugLogSink {
  const { logFile } = options;
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
  const keepLines = options.keepLines ?? DEFAULT_KEEP_LINES;
  const logsDir = path.dirname(logFile);

  const rotateIfLarge = async () => {
    const size = await stat(logFile)
      .then((s) => s.size)
      .catch(() => 0);
    if (size <= maxBytes) return;
    const raw = await readFile(logFile, "utf-8").catch(() => "");
    const lines = raw.split("\n").filter(Boolean);
    const kept = lines.slice(-keepLines);
    await writeFile(logFile, kept.length ? `${kept.join("\n")}\n` : "");
  };

  const append = async (type: string, data?: unknown): Promise<void> => {
    await mkdir(logsDir, { recursive: true });
    await appendFile(logFile, `${JSON.stringify({ ts: Date.now(), type, data })}\n`);
    await rotateIfLarge();
  };

  const readTail = async (tail = 200): Promise<string[]> => {
    const clamped = Math.max(1, Math.min(2000, tail));
    const raw = await readFile(logFile, "utf-8").catch(() => "");
    return raw.split("\n").filter(Boolean).slice(-clamped);
  };

  const clear = async (): Promise<void> => {
    await mkdir(logsDir, { recursive: true });
    await rename(logFile, `${logFile}.${Date.now()}.bak`).catch(() => {});
  };

  return { logFile, append, readTail, clear };
}

export interface DebugLogHandlerOptions {
  maxBodyBytes?: number;
}

export function createDebugLogHandler(
  sink: DebugLogSink,
  options: DebugLogHandlerOptions = {},
): (req: IncomingMessage & ReadableBodyLike, res: ServerResponse) => Promise<void> {
  const maxBodyBytes = options.maxBodyBytes ?? 512 * 1024;

  return async (req, res) => {
    try {
      if (req.method === "POST") {
        const parsed: unknown = JSON.parse(await readRequestBody(req, maxBodyBytes));
        const events = Array.isArray(parsed) ? parsed : [parsed];
        for (const e of events) {
          const { type, data } = e as { type: string; data?: unknown };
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
    } catch (err) {
      res.statusCode = 400;
      res.end(err instanceof Error ? err.message : String(err));
    }
  };
}
