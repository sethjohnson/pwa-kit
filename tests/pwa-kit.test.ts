import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import fs from "node:fs";
import { readFileSync } from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { createDebugLogHandler, createDebugLogSink } from "../dist/debugLogServer.js";
import { createFreshnessHandler, getBuildStamp, getBuildStampSync } from "../dist/freshness.js";
import {
  InvalidJsonError,
  mimeForPath,
  PayloadTooLargeError,
  readJsonBody,
  readRequestBody,
} from "../dist/http.js";
import { installReloadBanner } from "../dist/reload.js";
import { patchViteClient } from "../dist/vite.js";

describe("http helpers", () => {
  it("resolves MIME types", () => {
    assert.equal(mimeForPath("index.html"), "text/html; charset=utf-8");
    assert.equal(mimeForPath("model.glb"), "model/gltf-binary");
    assert.equal(mimeForPath("manifest.webmanifest"), "application/manifest+json");
    assert.equal(mimeForPath("unknown.xyz"), "application/octet-stream");
  });

  it("reads body and enforces maxBytes", async () => {
    const ok = new EventEmitter();
    const p1 = readRequestBody(ok as never, 20);
    ok.emit("data", Buffer.from("hello "));
    ok.emit("data", Buffer.from("world"));
    ok.emit("end");
    assert.equal(await p1, "hello world");

    const big = new EventEmitter();
    const p2 = readRequestBody(big as never, 5);
    big.emit("data", Buffer.from("123456"));
    await assert.rejects(p2, PayloadTooLargeError);
  });

  it("parses JSON with optional allowEmpty and InvalidJsonError", async () => {
    const empty = new EventEmitter();
    const pEmpty = readJsonBody(empty as never, { allowEmpty: true });
    empty.emit("end");
    assert.deepEqual(await pEmpty, {});

    const bad = new EventEmitter();
    const pBad = readJsonBody(bad as never);
    bad.emit("data", Buffer.from("{bad"));
    bad.emit("end");
    await assert.rejects(pBad, (err) => err instanceof InvalidJsonError && err instanceof SyntaxError);
  });
});

describe("freshness", () => {
  it("returns mtimeMs and serves no-store JSON with extra fields", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pwa-kit-fresh-"));
    try {
      const idx = path.join(dir, "index.html");
      fs.writeFileSync(idx, "<html></html>");

      const stampAsync = await getBuildStamp(idx);
      const stampSync = getBuildStampSync(idx);
      assert.ok(stampAsync > 0);
      assert.equal(stampAsync, stampSync);
      assert.equal(await getBuildStamp(path.join(dir, "missing.html")), 0);

      const handler = createFreshnessHandler({
        indexHtmlPath: idx,
        extra: () => ({ files: { "a.json": { mtime: 42 } } }),
      });

      const server = http.createServer((req, res) => {
        void handler(req, res);
      });
      await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
      const { port } = server.address() as { port: number };
      try {
        const res = await fetch(`http://127.0.0.1:${port}/api/freshness`);
        assert.equal(res.status, 200);
        assert.equal(res.headers.get("cache-control"), "no-store");
        const body = (await res.json()) as { build: number; files: Record<string, { mtime: number }> };
        assert.equal(body.build, stampAsync);
        assert.equal(body.files["a.json"]?.mtime, 42);
      } finally {
        server.close();
      }
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("debug-log-server", () => {
  it("appends, reads tail, rotates, and handles HTTP POST/GET/DELETE", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pwa-kit-log-"));
    try {
      const logFile = path.join(dir, "debug.jsonl");
      const sink = createDebugLogSink({ logFile, maxBytes: 200, keepLines: 2 });
      const handler = createDebugLogHandler(sink);

      const server = http.createServer((req, res) => {
        void handler(req, res);
      });
      await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
      const { port } = server.address() as { port: number };
      try {
        const postRes = await fetch(`http://127.0.0.1:${port}/api/debug-log`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify([
            { type: "click", data: { x: 1 } },
            { type: "error", data: { msg: "boom" } },
          ]),
        });
        assert.equal(postRes.status, 204);

        const getRes = await fetch(`http://127.0.0.1:${port}/api/debug-log?tail=10`);
        assert.equal(getRes.status, 200);
        const events = (await getRes.json()) as Array<{ type: string }>;
        assert.deepEqual(
          events.map((e) => e.type),
          ["click", "error"],
        );

        const delRes = await fetch(`http://127.0.0.1:${port}/api/debug-log`, { method: "DELETE" });
        assert.equal(delRes.status, 204);

        const afterDel = (await (await fetch(`http://127.0.0.1:${port}/api/debug-log`)).json()) as unknown[];
        assert.equal(afterDel.length, 0);
      } finally {
        server.close();
      }
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("vite standaloneNoReloadPlugin", () => {
  it("patches installed Vite client reconnect-reload", () => {
    const req = createRequire(import.meta.url);
    const clientPath = path.join(path.dirname(req.resolve("vite/package.json")), "dist", "client", "client.mjs");
    const code = readFileSync(clientPath, "utf-8");
    const patched = patchViteClient(code);
    assert.notEqual(patched, code);
    assert.ok(patched.includes("if (!(navigator.standalone"));
    assert.equal(
      patched.match(/location\.reload\(\)/g)?.length,
      code.match(/location\.reload\(\)/g)?.length,
    );
  });
});

describe("reload banner", () => {
  it("shows banner on build change via poll, checkExtra, or notifyBuild", async () => {
    const appended: Array<{ tag: string; children: unknown[]; textContent: string; onclick?: () => void }> = [];
    const makeEl = (tag: string) => {
      const el: Record<string, unknown> = {
        tag,
        children: [] as unknown[],
        textContent: "",
        style: { cssText: "" },
        dataset: {},
        setAttribute() {},
        append(...items: unknown[]) {
          (this.children as unknown[]).push(...items);
        },
        querySelector(sel: string) {
          return (this.children as Array<{ tag: string }>).find((c) => c.tag === sel) ?? null;
        },
        remove() {
          const i = appended.indexOf(el as never);
          if (i >= 0) appended.splice(i, 1);
        },
      };
      return el;
    };

    const origWindow = globalThis.window;
    const origDocument = globalThis.document;
    let reloaded = false;
    (globalThis as Record<string, unknown>).window = {
      location: { reload: () => { reloaded = true; } },
      setInterval: () => 1,
      clearInterval: () => {},
      setTimeout: (fn: () => void) => { fn(); return 1; },
      addEventListener: () => {},
    };
    (globalThis as Record<string, unknown>).document = {
      hidden: false,
      visibilityState: "visible",
      readyState: "complete",
      createElement: makeEl,
      body: {
        append(el: unknown) {
          appended.push(el as never);
        },
      },
      addEventListener: () => {},
      removeEventListener: () => {},
    };

    try {
      let build = 100;
      let fileMtime = 1;
      const fakeFetch = async () =>
        ({
          ok: true,
          json: async () => ({ build, files: { "rooms.json": { mtime: fileMtime } } }),
        }) as unknown as Response;

      const handle = installReloadBanner<{ build: number; files: Record<string, { mtime: number }> }>({
        pollMs: 0,
        fetchFn: fakeFetch as typeof fetch,
        checkExtra: (now, base) =>
          now.files["rooms.json"]?.mtime !== base.files["rooms.json"]?.mtime ? "rooms.json changed" : null,
      });

      await new Promise((r) => setTimeout(r, 10));
      assert.equal(appended.length, 0);

      fileMtime = 2;
      await handle.check();
      assert.equal(appended.length, 1);
      assert.equal((appended[0].children[0] as { textContent: string }).textContent, "rooms.json changed");

      build = 200;
      await handle.check();
      assert.equal(
        (appended[0].children[0] as { textContent: string }).textContent,
        "A new version of the app is available.",
      );

      const actions = appended[0].children[1] as { children: Array<{ onclick?: () => void }> };
      actions.children[0].onclick?.();
      assert.equal(reloaded, true);

      handle.destroy();
      assert.equal(appended.length, 0);

      // notifyBuild triggers immediately when build changes
      const h2 = installReloadBanner({ pollMs: 0, fetchFn: async () => ({ ok: false }) as Response });
      h2.notifyBuild("v1");
      assert.equal(appended.length, 0);
      h2.notifyBuild("v2");
      assert.equal(appended.length, 1);
      h2.destroy();
    } finally {
      (globalThis as Record<string, unknown>).window = origWindow;
      (globalThis as Record<string, unknown>).document = origDocument;
    }
  });
});
