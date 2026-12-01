export interface FreshnessPayload {
  build: number | string;
  [key: string]: unknown;
}

export interface ReloadBannerStyle {
  bg?: string;
  color?: string;
  border?: string;
  buttonBg?: string;
  buttonColor?: string;
}

export interface ServiceWorkerOptions {
  url?: string;
  updateOnVisible?: boolean;
}

export interface ReloadBannerOptions<T extends FreshnessPayload = FreshnessPayload> {
  endpoint?: string;
  pollMs?: number;
  enabled?: boolean;
  message?: string;
  buttonLabel?: string;
  fetchFn?: typeof fetch;
  headers?: () => Record<string, string> | undefined;
  checkExtra?: (now: T, baseline: T) => string | null;
  onReload?: () => void | Promise<void>;
  serviceWorker?: ServiceWorkerOptions | false;
  style?: ReloadBannerStyle;
}

export interface ReloadBannerHandle {
  check: () => Promise<void>;
  notifyBuild: (build: number | string) => void;
  show: (message?: string) => void;
  dismiss: () => void;
  destroy: () => void;
}

const DEFAULT_MESSAGE = "A new version of the app is available.";

async function activateWaitingWorkerAndReload(
  registration: ServiceWorkerRegistration | null,
): Promise<void> {
  const waiting = registration?.waiting;
  if (!waiting || typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    window.location.reload();
    return;
  }

  let reloaded = false;
  const finish = () => {
    if (reloaded) return;
    reloaded = true;
    window.location.reload();
  };

  navigator.serviceWorker.addEventListener("controllerchange", finish, { once: true });
  waiting.postMessage({ type: "SKIP_WAITING" });
  window.setTimeout(finish, 1500);
}

export function installReloadBanner<T extends FreshnessPayload = FreshnessPayload>(
  options: ReloadBannerOptions<T> = {},
): ReloadBannerHandle {
  const enabled = options.enabled ?? true;
  if (!enabled || typeof window === "undefined" || typeof document === "undefined") {
    return {
      check: async () => {},
      notifyBuild: () => {},
      show: () => {},
      dismiss: () => {},
      destroy: () => {},
    };
  }

  const endpoint = options.endpoint ?? "/api/freshness";
  const pollMs = options.pollMs ?? 20_000;
  const defaultMessage = options.message ?? DEFAULT_MESSAGE;
  const buttonLabel = options.buttonLabel ?? "Reload";
  const realFetch = options.fetchFn ?? window.fetch.bind(window);
  const style = options.style ?? {};

  let baseline: T | null = null;
  let baselineBuild: number | string | null = null;
  let bar: HTMLElement | null = null;
  let swRegistration: ServiceWorkerRegistration | null = null;
  let destroyed = false;

  const dismiss = () => {
    bar?.remove();
    bar = null;
  };

  const triggerReload = () => {
    if (options.onReload) {
      void options.onReload();
    } else {
      void activateWaitingWorkerAndReload(swRegistration);
    }
  };

  const show = (message = defaultMessage) => {
    if (destroyed) return;
    if (bar) {
      const span = bar.querySelector("span");
      if (span) span.textContent = message;
      return;
    }

    const bg = style.bg ?? "var(--pwa-banner-bg, #18181b)";
    const color = style.color ?? "var(--pwa-banner-color, #e4e4e7)";
    const border = style.border ?? "var(--pwa-banner-border, #3f3f46)";
    const buttonBg = style.buttonBg ?? "var(--pwa-banner-btn-bg, #fafafa)";
    const buttonColor = style.buttonColor ?? "var(--pwa-banner-btn-color, #18181b)";

    bar = document.createElement("div");
    bar.setAttribute("role", "status");
    bar.setAttribute("aria-live", "polite");
    bar.dataset.pwaReloadBanner = "true";
    bar.style.cssText =
      `position:fixed;left:0;right:0;bottom:0;z-index:2147483647;display:flex;gap:12px;align-items:center;justify-content:space-between;` +
      `padding:10px 14px calc(10px + env(safe-area-inset-bottom));background:${bg};color:${color};border-top:1px solid ${border};` +
      `font:13px system-ui,-apple-system,sans-serif;box-shadow:0 -4px 16px rgba(0,0,0,0.35)`;

    const text = document.createElement("span");
    text.textContent = message;

    const actions = document.createElement("div");
    actions.style.cssText = "display:flex;gap:8px;align-items:center;flex-shrink:0";

    const button = document.createElement("button");
    button.type = "button";
    button.textContent = buttonLabel;
    button.style.cssText =
      `padding:6px 14px;border:0;border-radius:6px;background:${buttonBg};color:${buttonColor};` +
      `font:600 13px system-ui,-apple-system,sans-serif;cursor:pointer`;
    button.onclick = triggerReload;

    actions.append(button);
    bar.append(text, actions);
    document.body.append(bar);
  };

  const notifyBuild = (build: number | string) => {
    if (destroyed || !build) return;
    if (baselineBuild === null) {
      baselineBuild = build;
      return;
    }
    if (build !== baselineBuild) {
      show(defaultMessage);
    }
  };

  const check = async () => {
    if (destroyed || document.hidden) return;
    let now: T;
    try {
      const extraHeaders = options.headers?.();
      const res = await realFetch(endpoint, {
        cache: "no-store",
        headers: extraHeaders,
      });
      if (!res.ok) return;
      now = (await res.json()) as T;
    } catch {
      return;
    }

    if (!baseline) {
      baseline = now;
      if (baselineBuild === null && now.build) {
        baselineBuild = now.build;
      } else if (baselineBuild !== null && now.build && now.build !== baselineBuild) {
        show(defaultMessage);
      }
      return;
    }

    if (now.build !== baseline.build) {
      show(defaultMessage);
      return;
    }

    if (options.checkExtra) {
      const msg = options.checkExtra(now, baseline);
      if (msg) show(msg);
    }
  };

  const onVisibility = () => {
    if (document.visibilityState === "visible") {
      void check();
      if (options.serviceWorker && options.serviceWorker.updateOnVisible !== false) {
        void swRegistration?.update().catch(() => undefined);
      }
    }
  };

  const watchRegistration = (reg: ServiceWorkerRegistration) => {
    swRegistration = reg;
    if (reg.waiting && navigator.serviceWorker.controller) {
      show(defaultMessage);
    }
    reg.addEventListener("updatefound", () => {
      const installing = reg.installing;
      if (!installing) return;
      installing.addEventListener("statechange", () => {
        if (installing.state === "installed" && navigator.serviceWorker.controller) {
          show(defaultMessage);
        }
      });
    });
  };

  if (options.serviceWorker && "serviceWorker" in navigator) {
    const swUrl = options.serviceWorker.url ?? "/sw.js";
    const register = () => {
      navigator.serviceWorker
        .register(swUrl)
        .then(watchRegistration)
        .catch(() => undefined);
    };
    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register, { once: true });
    }
  }

  void check();
  const intervalId = pollMs > 0 ? window.setInterval(() => void check(), pollMs) : null;
  document.addEventListener("visibilitychange", onVisibility);

  const destroy = () => {
    destroyed = true;
    if (intervalId !== null) window.clearInterval(intervalId);
    document.removeEventListener("visibilitychange", onVisibility);
    dismiss();
  };

  return { check, notifyBuild, show, dismiss, destroy };
}
