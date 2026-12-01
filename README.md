# @seth/pwa-kit

Shared browser, React, Vite, and Node server primitives for `formwork` and `taskmaster`.

## Modules

- `@seth/pwa-kit/reload`: Freshness polling, Service Worker waiting-state activation, SSE build-change notifications, and safe-area reload banner.
- `@seth/pwa-kit/freshness`: Server build-stamp helper and `/api/freshness` handler.
- `@seth/pwa-kit/draft`: `localStorage`-backed form draft persistence with TTL expiry (`useDraftState`).
- `@seth/pwa-kit/dialog`: Safari fallback for `<dialog closedby="any">`.
- `@seth/pwa-kit/ios-top-edge`: Standalone-only opaque fixed top-edge strip and `--pwa-top-edge-clearance` variable for iOS 26/27 blur mitigation.
- `@seth/pwa-kit/debug-log`: Client event/status batching and global error listeners.
- `@seth/pwa-kit/debug-log-server`: Rotating JSONL log sink and HTTP handler (`POST`/`GET`/`DELETE`).
- `@seth/pwa-kit/error-boundary`: React `ErrorBoundary` with pluggable error reporting.
- `@seth/pwa-kit/http`: MIME lookup and bounded Node request body / JSON readers.
- `@seth/pwa-kit/vite`: `standaloneNoReloadPlugin` (iOS PWA dev guard) and `debugLogPlugin`.

## Development

```bash
npm install
npm test
```

Commit `dist/` after running `npm run build` so consumers installing via git (`npm ci`) need no build step or TypeScript devDependencies.
