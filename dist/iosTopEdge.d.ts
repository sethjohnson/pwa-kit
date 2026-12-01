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
/**
 * Mitigates the iOS 26/27 standalone PWA top-edge progressive blur:
 * 1. Injects a standalone-only CSS variable `--pwa-top-edge-clearance` (`calc(env(safe-area-inset-top, 0px) + extraTopPaddingPx)`).
 * 2. Inserts a real DOM fixed opaque strip at `top: 0` (height `max(minHeightPx, env(safe-area-inset-top, 0px))`)
 *    so WebKit's `sampledPageTopColor` heuristic locks onto a solid opaque surface instead of blurring scrolled content.
 * No-op outside `@media (display-mode: standalone)` via CSS media scoping.
 */
export declare function installIosTopEdgeFix(options?: IosTopEdgeFixOptions): IosTopEdgeFixHandle;
//# sourceMappingURL=iosTopEdge.d.ts.map