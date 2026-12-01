import type { Plugin } from "vite";
import { createDebugLogHandler, createDebugLogSink, type DebugLogSink } from "./debugLogServer.js";

const RECONNECT_RELOAD = /(await waitForSuccessfulPing\(url\.href\);\s*)location\.reload\(\);/;
const IS_INSTALLED_APP = `(navigator.standalone || matchMedia("(display-mode: standalone)").matches)`;

/** Returns Vite's client source with reconnect-reload skipped in installed PWAs. */
export function patchViteClient(code: string): string {
  return code.replace(RECONNECT_RELOAD, `$1if (!${IS_INSTALLED_APP}) location.reload();`);
}

export function standaloneNoReloadPlugin(): Plugin {
  return {
    name: "pwa-kit:standalone-no-reconnect-reload",
    apply: "serve",
    transform(code, id) {
      if (!/vite[\\/]dist[\\/]client[\\/]client\.mjs/.test(id)) return;
      const patched = patchViteClient(code);
      if (patched === code) {
        this.warn(
          "standaloneNoReloadPlugin: Vite's reconnect-reload code was not found; installed PWAs will reload on every resume.",
        );
        return;
      }
      return { code: patched, map: null };
    },
  };
}

export interface DebugLogPluginOptions {
  logFile: string;
  route?: string;
  maxBytes?: number;
  keepLines?: number;
  sink?: DebugLogSink;
}

export function debugLogPlugin(options: DebugLogPluginOptions): Plugin {
  const route = options.route ?? "/api/debug-log";
  const sink =
    options.sink ??
    createDebugLogSink({
      logFile: options.logFile,
      maxBytes: options.maxBytes,
      keepLines: options.keepLines,
    });
  const handler = createDebugLogHandler(sink);

  return {
    name: "pwa-kit:debug-log",
    configureServer(server) {
      server.middlewares.use(route, handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(route, handler);
    },
  };
}
