const DEFAULT_IMMEDIATE = ["error", "react-error", "unhandledrejection", "texture"];
function describeTarget(el) {
    if (!(el instanceof Element))
        return undefined;
    const rect = el.getBoundingClientRect();
    return {
        tag: el.tagName.toLowerCase(),
        id: el.id || undefined,
        class: typeof el.className === "string" && el.className ? el.className.slice(0, 120) : undefined,
        text: el.textContent?.trim().slice(0, 60) || undefined,
        rect: { x: Math.round(rect.x), y: Math.round(rect.y), w: Math.round(rect.width), h: Math.round(rect.height) },
    };
}
export function createDebugLog(options) {
    const enabled = options.enabled;
    const endpoint = options.endpoint ?? "/api/debug-log";
    const flushMs = options.flushMs ?? 300;
    const batchSize = options.batchSize ?? 25;
    const immediateTypes = new Set(options.immediateTypes ?? DEFAULT_IMMEDIATE);
    let queue = [];
    let flushTimer = null;
    let status = {};
    let listenersAttached = false;
    const flush = () => {
        if (flushTimer) {
            clearTimeout(flushTimer);
            flushTimer = null;
        }
        if (queue.length === 0)
            return;
        const batch = queue;
        queue = [];
        fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(batch),
            keepalive: true,
        }).catch(() => { });
    };
    const logEvent = (type, data) => {
        if (!enabled)
            return;
        queue.push({ type, data });
        if (immediateTypes.has(type) || queue.length >= batchSize) {
            flush();
        }
        else if (!flushTimer) {
            flushTimer = setTimeout(flush, flushMs);
        }
    };
    const setStatus = (patch) => {
        if (!enabled)
            return;
        const changed = Object.keys(patch).some((key) => !Object.is(status[key], patch[key]));
        if (!changed)
            return;
        status = { ...status, ...patch };
        logEvent("status", status);
    };
    const reportViewport = () => {
        setStatus({
            viewport: {
                width: window.innerWidth,
                height: window.innerHeight,
                dpr: window.devicePixelRatio,
            },
        });
    };
    const initGlobalListeners = () => {
        if (!enabled || listenersAttached || typeof window === "undefined" || typeof document === "undefined")
            return;
        listenersAttached = true;
        reportViewport();
        setStatus({ path: window.location.pathname });
        let resizeTimer = null;
        window.addEventListener("resize", () => {
            if (resizeTimer)
                clearTimeout(resizeTimer);
            resizeTimer = setTimeout(reportViewport, 200);
        });
        document.addEventListener("click", (e) => logEvent("click", { x: e.clientX, y: e.clientY, target: describeTarget(e.target) }), { capture: true });
        let lastMove = 0;
        document.addEventListener("pointermove", (e) => {
            const now = Date.now();
            if (now - lastMove < 500)
                return;
            lastMove = now;
            logEvent("pointermove", { x: e.clientX, y: e.clientY });
        }, { capture: true, passive: true });
        document.addEventListener("visibilitychange", () => logEvent("visibility", { hidden: document.hidden }));
        window.addEventListener("error", (e) => logEvent("error", {
            message: e.message,
            filename: e.filename,
            lineno: e.lineno,
            colno: e.colno,
            stack: e.error?.stack,
        }));
        window.addEventListener("unhandledrejection", (e) => logEvent("unhandledrejection", {
            reason: String(e.reason),
            stack: e.reason instanceof Error ? e.reason.stack : undefined,
        }));
        window.addEventListener("pagehide", () => {
            if (queue.length === 0)
                return;
            navigator.sendBeacon(endpoint, JSON.stringify(queue));
            queue = [];
        });
    };
    if (options.autoInitListeners !== false && enabled && typeof window !== "undefined") {
        initGlobalListeners();
    }
    return { enabled, logEvent, setStatus, flush, initGlobalListeners };
}
//# sourceMappingURL=debugLog.js.map