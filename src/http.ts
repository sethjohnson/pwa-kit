import type { IncomingMessage } from "node:http";
import path from "node:path";

export const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ktx2": "image/ktx2",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
  ".bin": "application/octet-stream",
  ".hdr": "application/octet-stream",
  ".wasm": "application/wasm",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
  ".mp4": "video/mp4",
};

export function mimeForPath(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_TYPES[ext] ?? "application/octet-stream";
}

export class PayloadTooLargeError extends Error {
  readonly statusCode = 413;
  readonly code = "PAYLOAD_TOO_LARGE";

  constructor(message = "Request body too large") {
    super(message);
    this.name = "PayloadTooLargeError";
  }
}

export class InvalidJsonError extends SyntaxError {
  readonly statusCode = 400;
  readonly code = "INVALID_JSON";

  constructor(message = "Invalid JSON body") {
    super(message);
    this.name = "InvalidJsonError";
  }
}

export interface ReadableBodyLike {
  // Compatible with Node IncomingMessage, Connect.IncomingMessage, and EventEmitter test doubles.
  on(event: string, listener: (...args: any[]) => void): unknown;
  destroy?: () => unknown;
}

export function readRequestBody(
  req: IncomingMessage | ReadableBodyLike,
  maxBytes?: number,
): Promise<string> {
  const stream = req as ReadableBodyLike;
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    let settled = false;

    const fail = (err: Error) => {
      if (settled) return;
      settled = true;
      reject(err);
    };

    stream.on("data", (chunk: Buffer | string) => {
      if (settled) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.length;
      if (maxBytes !== undefined && total > maxBytes) {
        if (typeof stream.destroy === "function") stream.destroy();
        fail(new PayloadTooLargeError());
        return;
      }
      chunks.push(buf);
    });

    stream.on("end", () => {
      if (settled) return;
      settled = true;
      resolve(Buffer.concat(chunks).toString("utf-8"));
    });

    stream.on("error", fail);
  });
}

export interface ReadJsonOptions {
  maxBytes?: number;
  allowEmpty?: boolean;
}

export async function readJsonBody<T = unknown>(
  req: IncomingMessage | ReadableBodyLike,
  options?: ReadJsonOptions,
): Promise<T> {
  const raw = await readRequestBody(req, options?.maxBytes);
  if (options?.allowEmpty && !raw.trim()) {
    return {} as T;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new InvalidJsonError();
  }
}
