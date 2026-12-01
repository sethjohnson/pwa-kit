import path from "node:path";
export const MIME_TYPES = {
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
export function mimeForPath(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    return MIME_TYPES[ext] ?? "application/octet-stream";
}
export class PayloadTooLargeError extends Error {
    statusCode = 413;
    code = "PAYLOAD_TOO_LARGE";
    constructor(message = "Request body too large") {
        super(message);
        this.name = "PayloadTooLargeError";
    }
}
export class InvalidJsonError extends SyntaxError {
    statusCode = 400;
    code = "INVALID_JSON";
    constructor(message = "Invalid JSON body") {
        super(message);
        this.name = "InvalidJsonError";
    }
}
export function readRequestBody(req, maxBytes) {
    const stream = req;
    return new Promise((resolve, reject) => {
        const chunks = [];
        let total = 0;
        let settled = false;
        const fail = (err) => {
            if (settled)
                return;
            settled = true;
            reject(err);
        };
        stream.on("data", (chunk) => {
            if (settled)
                return;
            const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
            total += buf.length;
            if (maxBytes !== undefined && total > maxBytes) {
                if (typeof stream.destroy === "function")
                    stream.destroy();
                fail(new PayloadTooLargeError());
                return;
            }
            chunks.push(buf);
        });
        stream.on("end", () => {
            if (settled)
                return;
            settled = true;
            resolve(Buffer.concat(chunks).toString("utf-8"));
        });
        stream.on("error", fail);
    });
}
export async function readJsonBody(req, options) {
    const raw = await readRequestBody(req, options?.maxBytes);
    if (options?.allowEmpty && !raw.trim()) {
        return {};
    }
    try {
        return JSON.parse(raw);
    }
    catch {
        throw new InvalidJsonError();
    }
}
//# sourceMappingURL=http.js.map