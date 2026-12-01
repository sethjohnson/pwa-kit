export interface IosTopEdgeFixOptions {
  /** Opaque CSS background color (or var(...) resolving to an opaque color) for the fixed top strip. */
  background?: string;
  /** Minimum strip height in px so WebKit's top-edge color sampler always locks onto it. Defaults to 11. */
  minHeightPx?: number;
  /** Extra top padding (px) added to --pwa-top-edge-clearance in standalone mode to clear iOS 27 blur. Defaults to 14. */
  extraTopPaddingPx?: number;
  /** z-index of the non-interactive fixed strip. Defaults to 50. */
  zIndex?: number;
  /** When true, also sets `body { padding-top: var(--pwa-top-edge-clearance); }` in standalone mode. Defaults to false. */
  applyBodyPadding?: boolean;
}

export interface IosTopEdgeFixHandle {
  setBackground: (background: string) => void;
  destroy: () => void;
}

const STYLE_ATTR = "data-pwa-ios-top-edge-style";
const SHIELD_ATTR = "data-pwa-ios-top-edge";

/**
 * Mitigates the iOS 26/27 standalone PWA top-edge progressive blur:
 * 1. Injects a standalone-only CSS variable `--pwa-top-edge-clearance` (`calc(env(safe-area-inset-top, 0px) + extraTopPaddingPx)`).
 * 2. Inserts a real DOM fixed opaque strip at `top: 0` (height `max(minHeightPx, env(safe-area-inset-top, 0px))`)
 *    so WebKit's `sampledPageTopColor` heuristic locks onto a solid opaque surface instead of blurring scrolled content.
 * No-op outside `@media (display-mode: standalone)` via CSS media scoping.
 */
export function installIosTopEdgeFix(options: IosTopEdgeFixOptions = {}): IosTopEdgeFixHandle {
  if (typeof document === "undefined") {
    return { setBackground: () => {}, destroy: () => {} };
  }

  const minHeightPx = options.minHeightPx ?? 11;
  const extraTopPaddingPx = options.extraTopPaddingPx ?? 14;
  const zIndex = options.zIndex ?? 50;
  let bg = options.background ?? "var(--pwa-top-edge-bg, #14161a)";

  document.querySelector(`style[${STYLE_ATTR}]`)?.remove();
  document.querySelector(`div[${SHIELD_ATTR}]`)?.remove();

  const styleEl = document.createElement("style");
  styleEl.setAttribute(STYLE_ATTR, "true");
  styleEl.textContent =
    `:root{--pwa-top-edge-clearance:env(safe-area-inset-top,0px);--pwa-top-edge-bg:${bg};}` +
    `[${SHIELD_ATTR}]{display:none;}` +
    `@media (display-mode: standalone){` +
    `:root{--pwa-top-edge-clearance:calc(env(safe-area-inset-top,0px) + ${extraTopPaddingPx}px);}` +
    `[${SHIELD_ATTR}]{display:block;position:fixed;top:0;left:0;right:0;width:100%;` +
    `height:max(${minHeightPx}px,env(safe-area-inset-top,0px));` +
    `background:var(--pwa-top-edge-bg);pointer-events:none;z-index:${zIndex};}` +
    (options.applyBodyPadding ? `body{padding-top:var(--pwa-top-edge-clearance);}` : "") +
    `}`;

  const shieldEl = document.createElement("div");
  shieldEl.setAttribute(SHIELD_ATTR, "true");
  shieldEl.setAttribute("aria-hidden", "true");

  document.head.append(styleEl);
  document.body.prepend(shieldEl);

  const setBackground = (nextBg: string) => {
    bg = nextBg;
    document.documentElement.style.setProperty("--pwa-top-edge-bg", bg);
  };

  const destroy = () => {
    styleEl.remove();
    shieldEl.remove();
  };

  return { setBackground, destroy };
}
