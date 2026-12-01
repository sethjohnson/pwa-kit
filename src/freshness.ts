import fs from "node:fs";
import { stat } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";

export async function getBuildStamp(indexHtmlPath: string): Promise<number> {
  const info = await stat(indexHtmlPath).catch(() => null);
  return info?.mtimeMs ?? 0;
}

export function getBuildStampSync(indexHtmlPath: string): number {
  try {
    return fs.statSync(indexHtmlPath).mtimeMs;
  } catch {
    return 0;
  }
}

export interface FreshnessHandlerOptions {
  indexHtmlPath: string;
  extra?: () => Promise<Record<string, unknown>> | Record<string, unknown>;
}

export function createFreshnessHandler(
  options: FreshnessHandlerOptions,
): (req: IncomingMessage, res: ServerResponse) => Promise<void> {
  return async (_req, res) => {
    const build = await getBuildStamp(options.indexHtmlPath);
    const extra = options.extra ? await options.extra() : undefined;
    const payload = JSON.stringify(extra ? { build, ...extra } : { build });
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end(payload);
  };
}
